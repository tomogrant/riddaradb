import { Component, inject, effect, computed, signal } from "@angular/core";
import { ActivatedRoute, ParamMap, RouterLink } from "@angular/router";
import { debounce, form, FormField, maxLength, required } from "@angular/forms/signals";
import { MotifNode } from "../motif-node/motif-node";
import { Modal } from "bootstrap";
import { MotifStore } from "../common/motif.store";
import { MotifModalService } from "../common/motif-modal.service";
import { Mode } from "../../shared/Enums";
import { QuillModule } from "ngx-quill";
import { IMotifForm } from "../common/IMotifForm";
import { PageHeader } from "../../page-header/page-header";
import { AuthService } from "../../auth/auth.service";
import { normaliseText } from "../../shared/text-normaliser";

@Component({
  selector: "app-motifs-all",
  imports: [MotifNode, FormField, QuillModule, PageHeader, RouterLink],
  templateUrl: "./motifs-all.html",
  styleUrl: "./motifs-all.css",
})
export class MotifsAll {
  constructor() {
    //Opens modal when modal state is not null
    effect(() => {
      if (this.$modalState() === null) {
        this.closeModals();
      }

      if (this.$modalState()?.mode === Mode.ADD || this.$modalState()?.mode === Mode.EDIT) {
        this.setForm();
        this.openAddEditModal();
      }

      if (this.$modalState()?.mode === Mode.DELETE) {
        this.openDeleteModal();
      }
    });
  }

  private motifStore = inject(MotifStore);
  private motifModalService = inject(MotifModalService);
  private route = inject(ActivatedRoute);
  private authService = inject(AuthService);

  protected $loggedIn = computed(() => this.authService.$loggedIn());
  protected $isAdmin = computed(() => this.authService.$isAdmin());

  protected readonly Mode = Mode;

  protected showValidationErrors: boolean = false;
  protected $initialising = computed(() => this.motifStore.$initialising());
  protected $requestLoading = computed(() => this.motifStore.$requestLoading());
  protected $searchLoading = computed(() => this.motifStore.$searchLoading());
  protected $searchActive = computed(() => this.motifStore.$searchActive());
  private $sagas = computed(() => this.motifStore.$sagaTitles());
  protected $filteredSagas = computed(() => {
    const sagas = this.$sagas();
    return sagas.filter((saga) =>
      normaliseText(saga.title).includes(normaliseText(this.filterForm.filterTerm().value())),
    );
  });
  protected $sagaMap = computed(() => new Map(this.$sagas().map((saga) => [saga.id, saga])));

  //Array signal for convenient display of pinboard.
  //There were too many data sources so this centralises everything.
  protected $pinnedNodesDisplay = computed(() => {
    return Array.from(this.$pinnedNodes().values()).map((node) => ({
      ...node,
      motifSagas: node.motifSagas
        .map((motifSaga) => ({
          ...motifSaga,
          saga: this.$sagaMap().get(motifSaga.sagaVersionId),
        }))
        //Filter out unpublished sagas if not logged in
        .filter((motifSagas) => (this.$loggedIn() ? motifSagas : motifSagas.saga?.published))
        .sort((a, b) => (a.saga?.abbreviation ?? "").localeCompare(b.saga?.abbreviation ?? "")),
    }));
  });

  protected $editModel = signal<IMotifForm>(this.createNewMotifForm());

  protected editForm = form(this.$editModel, (fieldPath) => {
    required(fieldPath.motifCode, { message: "Motif code is required." });
    required(fieldPath.motifName, { message: "Motif name is required." });

    maxLength(fieldPath.motifCode, 255);
    maxLength(fieldPath.motifName, 255);
    maxLength(fieldPath.description, 5000);
  });

  protected $searchModel = signal({
    searchTerm: "",
  });

  protected $filterModel = signal({
    filterTerm: "",
  });

  protected searchForm = form(this.$searchModel);
  protected filterForm = form(this.$filterModel, (schemaPath) => {
    debounce(schemaPath.filterTerm, 250);
  });

  //SIGNALS
  protected $rootIds = this.motifStore.$rootIds;
  protected $modalState = computed(() => this.motifModalService.$modalState());
  protected $pinnedNodes = computed(() => this.motifStore.$pinnedNodes());
  protected $searchMessage = computed(() => this.motifStore.$searchMessage());
  protected $showColourCoding = computed(() => this.motifStore.$showColourCoding());

  protected readonly selectedSagaMap = computed(() => {
    const map = new Map<
      number,
      {
        pageChapterNumber: string;
        inBoberg: boolean;
      }
    >();

    for (const saga of this.$editModel().sagas) {
      map.set(saga.sagaVersionId, {
        pageChapterNumber: saga.pageChapterNumber,
        inBoberg: saga.inBoberg,
      });
    }

    return map;
  });

  //Current node is whatever is sent by the recursive motif node component.
  //In the case of adding a child, this is the parent's ID.
  //In the case of editing or deleting, this is the ID of the motif to be edited.
  //If adding a root node via this page, the ID is null as it neither exists
  //nor has a parent.
  protected $currentNode = computed(() => {
    const state = this.$modalState();

    if (state?.motifId == null) {
      return null;
    }

    return this.motifStore.getMotifNode(state.motifId);
  });

  ngOnInit() {
    this.initialise();
  }

  private async initialise() {
    this.searchForm.searchTerm().value.set("");
    await this.motifStore.initialise();

    const searchTerm = this.route.snapshot.paramMap.get("searchterm");
    if (!searchTerm) return;
    this.searchForm.searchTerm().value.set(searchTerm);

    this.motifStore.search(searchTerm, true);

    requestAnimationFrame(() => {
      document.querySelector("#searchBar")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  private createNewMotifForm(): IMotifForm {
    return {
      motifCode: "",
      motifName: "",
      description: "",
      sagas: [],
    };
  }

  protected updateSelection(id: number) {
    //Called when a checkbox next to a saga is clicked. Gets ID from DOM.
    //Removes saga (id, pageChapterNumber) from array or adds
    //with an empty pageChapterNumber
    this.$editModel.update((current) => {
      const index = current.sagas.findIndex((saga) => saga.sagaVersionId === id);
      //Saga already associated with motif; remove
      if (index >= 0) {
        return {
          ...current,
          //collection of sagas whose IDs do not match the ID provided
          sagas: current.sagas.filter((saga) => saga.sagaVersionId !== id),
        };
      }

      //Saga not associated with motif; add
      return {
        ...current,
        sagas: [
          ...current.sagas,
          {
            sagaVersionId: id,
            pageChapterNumber: "",
            inBoberg: true,
          },
        ],
      };
    });
  }

  protected updateBoberg(id: number) {
    this.$editModel.update((current) => ({
      ...current,
      sagas: current.sagas.map((saga) => (saga.sagaVersionId === id ? { ...saga, inBoberg: !saga.inBoberg } : saga)),
    }));
  }

  //Called when a page/chapter number field associated with a saga changes
  protected updatePageChapterNumber(id: number, pageChapterNumber: string) {
    this.$editModel.update((current) => {
      return {
        ...current,
        sagas: current.sagas.map((saga) =>
          saga.sagaVersionId === id ? { ...saga, pageChapterNumber: pageChapterNumber } : saga,
        ),
      };
    });
  }

  protected submitSearchRequest() {
    this.motifStore.search(this.$searchModel().searchTerm.trim(), false);
  }

  protected clearSearch() {
    this.searchForm.searchTerm().value.set("");
    this.motifStore.clearSearch();
  }

  protected collapseAll() {
    this.motifStore.collapseAll();
  }

  protected toggleColourCoding() {
    this.motifStore.toggleColourCoding();
  }

  protected togglePinnedNode(id: number) {
    this.motifStore.togglePinnedNode(id);
  }

  protected movePinnedNode(id: number, direction: number) {
    this.motifStore.movePinnedNode(id, direction);
  }

  protected clearPinnedNodes() {
    this.closeClearPinboardModal();
    this.motifStore.clearPinnedNodes();
  }

  protected async openAddModal() {
    if (!(await this.authService.isAuthenticated())) return;
    //No motif ID is passed in here, as we
    //are adding a new root motif
    this.motifModalService.openAddModal();
  }

  private setForm() {
    this.showValidationErrors = false;
    this.filterForm.filterTerm().value.set("");
    const currentNode = this.$currentNode();
    if (this.$modalState()?.mode == Mode.ADD) {
      this.$editModel.set(this.createNewMotifForm());
    }
    if (this.$modalState()?.mode == Mode.EDIT) {
      if (!currentNode) return;
      console.log(currentNode.id);
      this.$editModel.set({
        motifCode: currentNode.motifCode,
        motifName: currentNode.motifName,
        description: currentNode.description,
        sagas: currentNode.motifSagas.map((saga) => ({ ...saga })),
      });
    }
  }

  protected openAddEditModal() {
    const templateModal = document.getElementById("editAddModal");

    if (templateModal != null) {
      var modal = Modal.getOrCreateInstance(templateModal);
      if (modal != null) {
        modal.show();
      }
    }
  }

  protected closeAddEditModal() {
    const templateModal = document.getElementById("editAddModal");

    if (templateModal != null) {
      var modal = Modal.getOrCreateInstance(templateModal);
      if (modal != null) {
        modal.show();
      }
    }
  }

  protected openDeleteModal() {
    const templateModal = document.getElementById("deleteModal");

    if (templateModal != null) {
      var modal = Modal.getOrCreateInstance(templateModal);
      if (modal != null) {
        modal.show();
      }
    }
  }

  private closeModals() {
    const addEditModal = document.getElementById("editAddModal");
    const deleteModal = document.getElementById("deleteModal");

    if (addEditModal != null) {
      var modal = Modal.getOrCreateInstance(addEditModal);
      if (modal != null) {
        modal.hide();
      }
    }

    if (deleteModal != null) {
      var modal = Modal.getOrCreateInstance(deleteModal);
      if (modal != null) {
        modal.hide();
      }
    }
  }

  protected openClearPinboardModal() {
    const clearPinboardModal = document.getElementById("pinboardModal");

    if (clearPinboardModal != null) {
      var modal = Modal.getOrCreateInstance(clearPinboardModal);
      if (modal != null) {
        modal.show();
      }
    }
  }

  protected closeClearPinboardModal() {
    const clearPinboardModal = document.getElementById("pinboardModal");

    if (clearPinboardModal != null) {
      var modal = Modal.getOrCreateInstance(clearPinboardModal);
      if (modal != null) {
        modal.hide();
      }
    }
  }

  protected setModalStateToClose() {
    this.motifModalService.closeModal();
  }

  protected submitForm() {
    const currentNode = this.$currentNode();

    if (this.editForm.motifCode().valid() && this.editForm.motifName().valid()) {
      if (this.$modalState()?.mode == Mode.ADD) {
        this.motifStore.postMotifNode({
          id: null,
          motifCode: this.editForm.motifCode().value().trim(),
          motifName: this.editForm.motifName().value().trim(),
          description: this.editForm.description().value().trim(),
          motifSagas: this.editForm.sagas().value(),
          //If adding child node, currentNode is the parent node; fill parentId.
          //If adding a root note, there is no parent; fill with null.
          parentId: !currentNode ? null : currentNode.id,
        });
      }
      if (this.$modalState()?.mode == Mode.EDIT) {
        if (!currentNode) return;
        this.motifStore.putMotifNode({
          ...currentNode,
          motifCode: this.editForm.motifCode().value().trim(),
          motifName: this.editForm.motifName().value().trim(),
          description: this.editForm.description().value().trim(),
          childCount: currentNode.childCount,
          motifSagas: this.editForm.sagas().value(),
        });
      }
    } else {
      this.showValidationErrors = true;
    }
  }

  protected deleteMotif() {
    const motifId = this.$currentNode()?.id;

    if (!motifId) return;
    this.motifStore.deleteMotifNode(motifId);
    this.setModalStateToClose();
  }
}
