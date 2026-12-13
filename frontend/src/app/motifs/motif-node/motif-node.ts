import { Component, ChangeDetectionStrategy, inject, input, computed } from "@angular/core";
import { MotifStore } from "../common/motif.store";
import { MotifModalService } from "../common/motif-modal.service";
import { RouterLink } from "@angular/router";
import { AuthService } from "../../auth/auth.service";
import { buildHighlightRedex, normaliseText } from "../../shared/text-normaliser";

interface MotifSagaVersion {
  sagaVersionId: number;
  sagaTitle: string;
  sagaAbbreviation: string;
  published: boolean;
  sagaId: number;
  pageChapterNumber: string | null;
  inBoberg: boolean;
}

@Component({
  selector: "app-motif-node",
  imports: [RouterLink],
  templateUrl: "./motif-node.html",
  styleUrl: "./motif-node.css",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MotifNode {
  private motifStore = inject(MotifStore);
  private motifModalService = inject(MotifModalService);
  private authService = inject(AuthService);

  //Inputs
  public $nodeId = input.required<number>();
  public $depth = input.required<number>();

  //Main node signal
  public $node = computed(() => this.motifStore.$motifNodes().get(this.$nodeId()));

  //Booleans
  protected $expanded = computed(() => this.motifStore.$expandedNodes().has(this.$nodeId()));
  protected $visible = computed(() => this.motifStore.$visibleNodes().has(this.$nodeId()));
  protected $result = computed(() => this.motifStore.$resultNodes().has(this.$nodeId()));

  protected $pinnedNode = computed(() => this.motifStore.$pinnedNodes().has(this.$nodeId()));

  //UI signals
  protected $searchActive = computed(() => this.motifStore.$searchActive());
  protected $searchTerm = computed(() => this.motifStore.$searchTerm());
  protected $showColourCoding = computed(() => this.motifStore.$showColourCoding());
  protected $expandLoading = computed(() => this.motifStore.$expandLoading());

  //Auth signals
  protected $loggedIn = computed(() => this.authService.$loggedIn());
  protected $isAdmin = computed(() => this.authService.$isAdmin());

  //Sagas
  private $sagas = computed(() => this.motifStore.$sagaTitles());
  protected $assignedSagas = computed(() => {
    const node = this.$node();
    if (!node) return;

    const sagaVersions: MotifSagaVersion[] = [];

    for (const sagaMotif of node.motifSagas) {
      const saga = this.$sagas().find((saga) => saga.id === sagaMotif.sagaVersionId);
      if (saga && (this.$loggedIn() || saga.published)) {
        sagaVersions.push({
          sagaVersionId: sagaMotif.sagaVersionId,
          sagaTitle: saga.title,
          sagaAbbreviation: saga.abbreviation,
          published: saga.published,
          sagaId: saga.sagaId,
          pageChapterNumber: sagaMotif.pageChapterNumber,
          inBoberg: sagaMotif.inBoberg,
        });
      }
    }

    return sagaVersions.sort((a, b) => a.sagaAbbreviation.localeCompare(b.sagaAbbreviation));
  });

  protected nodeColour: string = "";

  //Functions
  ngOnInit() {
    this.setBackgroundColour();
  }

  protected toggleExpand() {
    if (this.$expanded()) {
      this.motifStore.collapse(this.$nodeId());
      console.log("COLLAPSING");
      return;
    }

    this.motifStore.expand(this.$nodeId());
    console.log("EXPANDING");

    const node = this.$node();

    //If node has at least one child AND no children have been assigned OR the amount of
    //assigned children is less than the total amount, then assign all children.
    if (node?.childCount && (!node?.childIds || node?.childIds.length < node?.childCount)) {
      this.motifStore.getMotifChildren(this.$nodeId());
    }
  }

  protected togglePinnedNode() {
    this.motifStore.togglePinnedNode(this.$nodeId());
  }

  protected async openAddModal() {
    if (!(await this.authService.isAuthenticated())) return;
    this.motifModalService.openAddModal(this.$nodeId());
  }

  protected async openEditModal() {
    if (!(await this.authService.isAuthenticated())) return;
    this.motifModalService.openEditModal(this.$nodeId());
  }

  protected async openDeleteModal() {
    if (!(await this.authService.isAuthenticated())) return;
    this.motifModalService.openDeleteModal(this.$nodeId());
  }

  private resetModal() {
    this.motifModalService.closeModal();
  }

  private setBackgroundColour() {
    switch (this.$depth()) {
      case 1:
        this.nodeColour = "rgb(255, 213, 213)";
        break;
      case 2:
        this.nodeColour = "rgb(255, 235, 213)";
        break;
      case 3:
        this.nodeColour = "rgb(251, 255, 213)";
        break;
      case 4:
        this.nodeColour = "rgb(221, 255, 213)";
        break;
      case 5:
        this.nodeColour = "rgb(213, 248, 255)";
        break;
      case 6:
        this.nodeColour = "rgb(219, 213, 255)";
        break;
      case 7:
        this.nodeColour = "rgb(255, 213, 252)";
        break;
      case 8:
        this.nodeColour = "rgb(255, 213, 213)";
        break;
      case 9:
        this.nodeColour = "rgb(255, 235, 213)";
        break;
      default:
        return;
    }
  }

  protected highlightText(textToHighlight: string | undefined) {
    if (textToHighlight && textToHighlight.length > 0 && this.$searchTerm()) {
      var re = buildHighlightRedex(this.$searchTerm());
      return textToHighlight.replace(re, (match) => `<mark>${match}</mark>`);
    } else {
      return "";
    }
  }

  protected highlightAbbreviation(saga: MotifSagaVersion) {
    const rawSearchTerm = this.$searchTerm();
    const abbreviation = saga.sagaAbbreviation;

    if (abbreviation && abbreviation.length > 0 && rawSearchTerm) {
      var re = buildHighlightRedex(rawSearchTerm);

      //First look for a match with the abbreviation itself
      if (re.test(abbreviation)) {
        return abbreviation.replace(re, (match) => `<mark>${match}</mark>`);
      } else {
        //Then look for a match with the saga title
        const match = normaliseText(saga.sagaTitle).includes(normaliseText(rawSearchTerm));
        if (match) {
          return `<mark>${abbreviation}</mark>`;
        }
      }
    }
    return abbreviation;
  }
}
