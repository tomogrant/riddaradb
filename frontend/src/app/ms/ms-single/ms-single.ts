import { FormGroup, FormControl, FormGroupName, FormArray, ReactiveFormsModule, Validators } from "@angular/forms";
import { Component, computed, DestroyRef, inject } from "@angular/core";
import { Modal } from "bootstrap";
import { RouterModule, Router, ActivatedRoute } from "@angular/router";
import { MsService } from "../common/ms.service";
import { CommonModule } from "@angular/common";
import { IMs } from "../common/IMs";
import { Mode } from "../../shared/Enums";
import { IMsRepositoryDto } from "../common/IMsRepositoryDto";
import { SagaService } from "../../sagas/common/saga.service";
import { ISagaTitleDto } from "../../sagas/common/ISagaTitleDto";
import { QuillModule } from "ngx-quill";
import { IMsSaga } from "../common/IMsSaga";
import { ValidatorFn, AbstractControl, ValidationErrors } from "@angular/forms";
import { Title } from "@angular/platform-browser";
import { PageHeader } from "../../page-header/page-header";
import { AuthService } from "../../auth/auth.service";
import { debounceTime, distinctUntilChanged } from "rxjs";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

@Component({
  selector: "app-ms-single",
  imports: [CommonModule, RouterModule, ReactiveFormsModule, QuillModule, PageHeader],
  templateUrl: "./ms-single.html",
  styleUrl: "./ms-single.css",
})
export class MsSingle {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private msService = inject(MsService);
  private sagaService = inject(SagaService);
  private title = inject(Title);
  private authService = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  private urlPattern =
    /^https:\/\/(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{2,24}\b(?:[-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;

  //Forms
  protected editForm = new FormGroup({
    id: new FormControl<number | null>({ value: null, disabled: true }),
    name: new FormControl<string>("", { nonNullable: true }),
    shelfmark: new FormControl<string>("", {
      nonNullable: true,
      validators: [Validators.required, this.shelfmarkUnique()],
    }),
    date: new FormControl<string>("", {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{4}(?:[-\u2013]\d{4})?$/)],
    }),
    entryLink: new FormControl<string>("", { nonNullable: true, validators: [Validators.pattern(this.urlPattern)] }),
    description: new FormControl<string>("", { nonNullable: true }),
    msSagas: new FormArray<FormGroup>([]),
    sagaFilter: new FormControl<string>("", { nonNullable: true }),
  });

  protected get id(): FormControl<number | null> {
    return this.editForm.controls.id;
  }

  protected get name(): FormControl<string> {
    return this.editForm.controls.name;
  }

  protected get shelfmark(): FormControl<string> {
    return this.editForm.controls.shelfmark;
  }

  protected get date(): FormControl<string> {
    return this.editForm.controls.date;
  }

  protected get entryLink(): FormControl<string> {
    return this.editForm.controls.entryLink;
  }

  protected get description(): FormControl<string> {
    return this.editForm.controls.description;
  }

  protected get msSagas(): FormArray<FormGroup> {
    return this.editForm.controls.msSagas;
  }

  protected get sagaFilter(): FormControl<string> {
    return this.editForm.controls.sagaFilter;
  }

  protected showValidationErrors: boolean = false;

  private sagas: ISagaTitleDto[] = [];
  protected activeMs: IMs = this.initialiseMs();
  protected attachedSagas: IMsSaga[] = [];
  private manuscriptsInRepo: IMs[] = [];
  protected repo: IMsRepositoryDto = this.initialiseRepository();
  protected initialising: boolean = false;
  protected loading: boolean = false;

  protected filteredSagaForms: {
    form: FormGroup;
    index: number;
  }[] = [];

  protected readonly Mode = Mode;
  protected mode: Mode = Mode.NONE;

  protected $loggedIn = computed(() => this.authService.$loggedIn());
  protected $isAdmin = computed(() => this.authService.$isAdmin());

  private index: number = 0;

  public ngOnInit() {
    this.setup();
  }

  private setup() {
    const mode = this.route.snapshot.paramMap.get("mode");
    const repoId = this.route.snapshot.paramMap.get("repoid");
    this.activeMs.msRepositoryId = Number(repoId);

    const idParam = this.route.snapshot.paramMap.get("id");
    const id = this.parameterValid(idParam);

    //ADD MODE
    if (mode == "add") {
      this.getSagas();
      this.getRepo();
      this.addMs();
    } else if (id) {
      this.initialising = true;
      this.msService.getMsEntryById(id).subscribe({
        next: (receivedEntry) => {
          this.activeMs = receivedEntry;
          this.title.setTitle("RiddaraDB - " + this.activeMs.shelfmark);
          this.getSagas();
          this.getRepo();
          this.initialising = false;
        },
        error: (err) => {
          console.log("Error getting MS: " + JSON.stringify(err.error));
          this.initialising = false;
          this.navigateToMsAllPage();
        },
      });
    } else {
      console.log("parameter is incorrect");
      this.navigateToMsAllPage();
    }

    this.sagaFilter.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (value) => this.updateSagaFilter(value ? String(value).trim().toLowerCase() : ""),
      });
  }

  private parameterValid(param: string | null): number | null {
    if (param !== null && /^\d+$/.test(param) && Number.isSafeInteger(Number(param)) && Number(param) > 0) {
      return Number(param);
    } else {
      return null;
    }
  }

  private initialiseSagaMsForms() {
    this.msSagas.clear();

    this.sagas.forEach((saga) => {
      var msSaga = this.activeMs.msSagaDtos.find((msSagaInMs) => msSagaInMs.sagaId == saga.id);
      this.msSagas.push(this.createSagaMsFormGroup(saga, msSaga));
    });

    this.updateSagaFilter("");
  }

  private createSagaMsFormGroup(saga: ISagaTitleDto, msSaga?: IMsSaga): FormGroup {
    const selected = !!msSaga;

    const sagaForm = new FormGroup({
      trackingId: new FormControl(this.index++),
      sagaId: new FormControl(saga.id, { nonNullable: true }),
      sagaTitle: new FormControl(saga.title, { nonNullable: true }),
      folioNumber: new FormControl<string>(
        {
          value: msSaga?.folioNumber ?? "",
          disabled: !selected,
        },
        { nonNullable: true, validators: Validators.required },
      ),
      note: new FormControl<string>(
        {
          value: msSaga?.note ?? "",
          disabled: !selected,
        },
        { nonNullable: true },
      ),
      selected: new FormControl<boolean>(selected),
    });

    this.configureFolioNumberState(sagaForm);

    return sagaForm;
  }

  //When the checkbox is checked, makes folio number field available;
  //when unchecked, field is disabled and contents are set to null
  private configureFolioNumberState(form: FormGroup) {
    form
      .get("selected")!
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((selected) => {
        const folioNumber = form.get("folioNumber");
        const note = form.get("note");

        if (folioNumber) {
          if (selected) {
            folioNumber.enable();
          } else {
            folioNumber.disable();
            folioNumber.setValue("");
          }
        }
        if (note) {
          if (selected) {
            note.enable();
          } else {
            note.disable();
            note.setValue("");
          }
        }
      });
  }

  //attachedSaga is used for dislaying MS saga data to the user.
  //If user is logged in, add to array; otherwise, only display saga information
  //if the saga in question is published.
  private setMsSagaTitles() {
    this.attachedSagas = [];
    this.activeMs.msSagaDtos.forEach((dto) => {
      const saga = this.sagas.find((saga) => dto.sagaId == saga.id);
      if (saga && (this.$loggedIn() || saga.published)) {
        this.attachedSagas.push({
          ...dto,
          sagaTitle: saga.title,
          published: saga.published,
        });
      }
    });
  }

  protected async editMs() {
    if (!(await this.authService.isAuthenticated())) return;

    this.mode = Mode.EDIT;
    this.showValidationErrors = false;
    //Recreate forms to refresh potentially stale input
    this.initialiseSagaMsForms();

    this.id.setValue(this.activeMs.id);
    this.name.setValue(this.activeMs.name ?? "");
    this.shelfmark.setValue(this.activeMs.shelfmark);
    this.date.setValue(this.activeMs.date);
    this.entryLink.setValue(this.activeMs.entryLink ?? "");
    this.description.setValue(this.activeMs.description ?? "");

    this.openAddEditModal();
  }

  protected addMs() {
    this.mode = Mode.ADD;
    this.showValidationErrors = false;
    this.sagaFilter.setValue("");
    //Form is already initialised, so no need to reset values here
    this.openAddEditModal();
  }

  protected submitAddOrEdit() {
    this.entryLink.setValue(this.cleanUrl(this.entryLink.value));

    this.shelfmark.updateValueAndValidity();
    this.date.updateValueAndValidity();
    this.entryLink.updateValueAndValidity();

    const formValue = this.editForm.getRawValue();

    const payload = {
      id: formValue.id,
      name: formValue.name.trim(),
      shelfmark: formValue.shelfmark.trim(),
      date: formValue.date.replaceAll("-", "\u2013").trim(),
      entryLink: formValue.entryLink.trim(),
      description: formValue.description ? formValue.description.replaceAll(/((?:&nbsp;)*)&nbsp;/g, "$1 ").trim() : "",
      msSagaDtos: formValue.msSagas
        .filter((saga) => saga["selected"])
        .map((saga) => ({
          sagaId: saga["sagaId"],
          folioNumber: String(saga["folioNumber"]).trim(),
          note: String(saga["note"]).trim(),
        })),
      msRepositoryId: this.activeMs.msRepositoryId,
    };

    if (this.editForm.valid) {
      if (this.mode === Mode.ADD) {
        this.postMs(payload);
      } else if (this.mode === Mode.EDIT) {
        this.updateMs(payload);
      }
    } else {
      this.showValidationErrors = true;
    }
  }

  cleanUrl(url: string) {
    let cleanUrl = url.trim();
    if (!cleanUrl) return "";

    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = `https://${cleanUrl}`;
    }
    return cleanUrl;
  }

  protected updateSagaFilter(searchTerm: string = "") {
    this.filteredSagaForms = this.msSagas.controls
      //Maps MS form and its index into object corresponding with filteredMsForms.
      //Index is the second argument of map().
      .map((form, index) => ({ form: form, index: index }))
      //Filter to only include those MS forms whose shelfmark matches query
      .filter((form) => String(form.form.get("sagaTitle")?.value).trim().toLowerCase().includes(searchTerm));
  }

  private getSagas() {
    this.sagaService.getSagaTitles().subscribe((sagas) => {
      this.sagas = [];
      sagas.forEach((saga) => this.sagas.push(saga));
      this.sagas.sort((a, b) => a.title.localeCompare(b.title));

      this.setMsSagaTitles();
      this.activeMs.msSagaDtos.sort((a, b) =>
        a.folioNumber?.localeCompare(b.folioNumber, undefined, { numeric: true }),
      );

      this.initialiseSagaMsForms();
    });
  }

  private getRepo() {
    this.msService.getMsRepositoryById(this.activeMs.msRepositoryId).subscribe((repo) => {
      this.repo = repo;

      if (this.repo.id) {
        this.msService.getMsEntriesByRepoId(this.repo?.id).subscribe((msEntries) => {
          this.manuscriptsInRepo = msEntries;
        });
      }
    });
  }

  protected navigateToMsAllPage() {
    this.closeAddEditModal();
    this.router.navigate([`ms`]);
  }

  private navigateToMsEntryPage(id: number) {
    this.closeAddEditModal();
    this.router.navigate([`ms/${id}`]);
  }

  protected openAddEditModal() {
    var editAddModal = document.getElementById("addEditMs");
    if (editAddModal != null) {
      var modal = Modal.getOrCreateInstance(editAddModal);
      modal?.show();
    }
  }

  protected closeAddEditModal() {
    var editAddModal = document.getElementById("addEditMs");
    if (editAddModal != null) {
      var modal = Modal.getInstance(editAddModal);
      modal?.hide();
    }
  }

  protected async openDeleteModal() {
    if (!(await this.authService.isAuthenticated())) return;

    var deleteModal = document.getElementById("deleteMs");
    if (deleteModal != null) {
      var modal = Modal.getOrCreateInstance(deleteModal);
      modal?.show();
    }
  }

  protected closeDeleteModal() {
    var deleteModal = document.getElementById("deleteMs");
    if (deleteModal != null) {
      var modal = Modal.getInstance(deleteModal);
      modal?.hide();
    }
  }

  private postMs(payload: IMs) {
    this.loading = true;
    this.msService.postMs(payload).subscribe({
      next: (ms) => {
        this.loading = false;
        this.closeAddEditModal();
        this.activeMs = ms;
        this.setMsSagaTitles();
        this.activeMs.msSagaDtos.sort((a, b) =>
          a.folioNumber?.localeCompare(b.folioNumber, undefined, { numeric: true }),
        );
        if (this.activeMs.id) {
          this.navigateToMsEntryPage(this.activeMs.id);
        }
      },
      error: (err) => {
        this.loading = false;
        this.closeAddEditModal();
        console.log("Posting MS failed; " + JSON.stringify(err));
      },
    });
  }

  private updateMs(payload: IMs) {
    this.loading = true;
    this.msService.putMs(payload).subscribe({
      next: (ms) => {
        this.loading = false;
        this.closeAddEditModal();
        this.activeMs = ms;
        this.setMsSagaTitles();
        this.activeMs.msSagaDtos.sort((a, b) =>
          a.folioNumber?.localeCompare(b.folioNumber, undefined, { numeric: true }),
        );
        this.closeAddEditModal();
      },
      error: (err) => {
        this.loading = false;
        this.closeAddEditModal();
        "Update MS failed: " + JSON.stringify(err);
      },
    });
  }

  protected deleteMs() {
    this.closeDeleteModal();

    if (this.activeMs.id) {
      this.msService.deleteMs(this.activeMs.id).subscribe({
        next: () => {
          this.navigateToMsAllPage();
        },
        error: (err) => console.log("problem with deleting: " + JSON.stringify(err)),
      });
    }
  }

  private initialiseMs(): IMs {
    return {
      id: null,
      name: "",
      shelfmark: "",
      date: "",
      description: "",
      msSagaDtos: [],
      msRepositoryId: 0,
    };
  }

  private initialiseRepository() {
    return {
      id: null,
      name: "",
      city: "",
      country: "",
      msIds: [],
    };
  }

  private shelfmarkUnique(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = String(control.value ?? "")
        .trim()
        .toLowerCase();

      if (!value) {
        return null;
      }

      const duplicate = this.manuscriptsInRepo.find(
        (ms) => ms.shelfmark.trim().toLowerCase() === value && ms.id !== control.parent?.get("id")?.value,
      );

      return duplicate ? { shelfmarkNotUnique: true } : null;
    };
  }
}
