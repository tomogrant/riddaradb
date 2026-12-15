import {
  FormGroup,
  FormControl,
  FormArray,
  AbstractControl,
  ValidationErrors,
  ReactiveFormsModule,
  Validators,
  ValidatorFn,
} from "@angular/forms";
import { AuthService } from "../../auth/auth.service";
import { Title } from "@angular/platform-browser";
import { Collapse, Modal, ScrollSpy } from "bootstrap";
import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  afterNextRender,
  Injector,
} from "@angular/core";
import { ActivatedRoute, RouterModule, Router } from "@angular/router";
import { CommonModule, formatDate } from "@angular/common";
import { QuillModule } from "ngx-quill";
import { IBib, PublicationType } from "../../bib/common/IBib";
import { BibService } from "../../bib/common/bib.service";
import { SagaService } from "../common/saga.service";
import { SagaMapper } from "../common/saga.mapper";
import { SagaDate } from "../common/SagaDate";
import { Mode } from "../../shared/Enums";
import { IBibVm } from "../../bib/common/IBibVm";
import { BibMapper } from "../../bib/common/bib.mapper";
import { ISagaVersionVm } from "../common/ISagaVersionVm";
import { IMotif } from "../../motifs/common/IMotif";
import { ISagaVm } from "../common/ISagaVm";
import { catchError, debounceTime, distinctUntilChanged, forkJoin, Observable, of, switchMap, tap } from "rxjs";
import { IMs } from "../../ms/common/IMs";
import { MsService } from "../../ms/common/ms.service";
import { ISagaTitleDto } from "../common/ISagaTitleDto";
import { PageHeader } from "../../page-header/page-header";
import { HttpErrorResponse } from "@angular/common/http";
import { CharactersService } from "../../characters/characters.service";
import { LocationsService } from "../../locations/locations.service";
import { ICharacterName } from "../../characters/ICharacterName";
import { ILocationName } from "../../locations/ILocationName";
import { normaliseText } from "../../shared/text-normaliser";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

@Component({
  selector: "app-saga-entry",
  imports: [CommonModule, RouterModule, ReactiveFormsModule, QuillModule, PageHeader],
  templateUrl: "./saga-single.html",
  styleUrl: "./saga-single.css",
})
export class SagaSingle implements OnInit {
  private route = inject(ActivatedRoute);
  private sagasService = inject(SagaService);
  private bibService = inject(BibService);
  private msService = inject(MsService);
  private sagaMapper = inject(SagaMapper);
  private bibMapper = inject(BibMapper);
  private router = inject(Router);
  private pageTitle = inject(Title);
  private authService = inject(AuthService);
  private charactersService = inject(CharactersService);
  private locationsService = inject(LocationsService);
  private destroyRef = inject(DestroyRef);

  protected $loggedIn = computed(() => this.authService.$loggedIn());
  protected $isAdmin = computed(() => this.authService.$isAdmin());

  protected readonly PublicationType = PublicationType;
  protected readonly SagaDate = SagaDate;
  protected readonly Mode = Mode;
  protected mode: Mode = Mode.NONE;

  protected sagaEntry: ISagaVm = this.initialiseSaga();

  protected sagaTitles: ISagaTitleDto[] = [];

  protected sagaVersionTrackingId: number = 0;
  protected msTrackingId: number = 0;

  private bibVms: IBibVm[] = [];
  protected filteredBibVms: IBibVm[] = [];
  protected motifs: IMotif[] = [];
  protected manuscripts: IMs[] = [];
  private characters: ICharacterName[] = [];
  private locations: ILocationName[] = [];

  protected filteredMsForms: {
    form: FormGroup;
    index: number;
  }[] = [];

  protected filteredLocations: Map<number, ILocationName[]> = new Map();
  protected filteredCharacters: Map<number, ICharacterName[]> = new Map();

  protected showValidationErrors: boolean = false;

  protected citation: string = "";
  protected citationFallback: string = "";
  protected copyButtonClicked: boolean = false;
  protected date: string = formatDate(Date.now(), "longDate", "en-UK");

  protected selectADateText: string = "Select a date:";
  protected sagaDatesUi: string[] = [];

  protected initialising: boolean = false;
  protected saveAsDraftLoading: boolean = false;
  protected publishLoading: boolean = false;

  protected editForm = new FormGroup({
    id: new FormControl<number | null>({ value: null, disabled: true }),
    title: new FormControl<string>("", {
      nonNullable: true,
      validators: [Validators.required, this.sagaTitleUnique()],
    }),
    translatedTitle: new FormControl<string>("", { nonNullable: true, validators: Validators.required }),
    pageAuthor: new FormControl<string>("", { nonNullable: true, validators: Validators.required }),
    translated: new FormControl<boolean>(false, { nonNullable: true }),
    published: new FormControl<boolean>(false, { nonNullable: true }),
    description: new FormControl<string>("", { nonNullable: true }),
    sagaVersionForms: new FormArray<FormGroup>([]),
    bibFilter: new FormControl<string>("", { nonNullable: true }),
    bibIds: new FormControl<number[]>([], { nonNullable: true }),
    msForms: new FormArray<FormGroup>([]),
    msFilter: new FormControl<string>("", { nonNullable: true }),
  });

  protected get title(): FormControl<string> {
    return this.editForm.controls.title;
  }

  protected get translatedTitle(): FormControl<string> {
    return this.editForm.controls.translatedTitle;
  }

  protected get pageAuthor(): FormControl<string> {
    return this.editForm.controls.pageAuthor;
  }

  protected get translated(): FormControl<boolean> {
    return this.editForm.controls.translated;
  }

  protected get published(): FormControl<boolean> {
    return this.editForm.controls.published;
  }

  protected get description(): FormControl<string> {
    return this.editForm.controls.description;
  }

  protected get sagaVersionForms(): FormArray<FormGroup> {
    return this.editForm.controls.sagaVersionForms;
  }

  protected get bibFilter(): FormControl<string> {
    return this.editForm.controls.bibFilter;
  }

  protected get bibIds(): FormControl<number[]> {
    return this.editForm.controls.bibIds;
  }

  protected get msForms(): FormArray<FormGroup> {
    return this.editForm.controls.msForms;
  }

  protected get msFilter(): FormControl<string> {
    return this.editForm.controls.msFilter;
  }

  //---------------
  //  INIT
  //---------------

  public ngOnInit() {
    this.initialising = true;
    const mode = this.route.snapshot.paramMap.get("mode");

    //ADD MODE
    if (mode == "add") {
      this.addSaga();
    } else {
      this.getSaga();
    }

    for (let sagaDate of Object.values(SagaDate)) {
      this.sagaDatesUi.push(this.mapDateToUi(sagaDate));
    }
    //Filters out "UNDEFINED"
    this.sagaDatesUi = this.sagaDatesUi.filter((sagaDate) => sagaDate.startsWith("1"));

    this.bibFilter.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (value) => this.updateBibFilter(value ? String(value).trim().toLowerCase() : ""),
      });

    this.msFilter.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (value) => this.updateMsFilter(value ? String(value).trim().toLowerCase() : ""),
      });
  }

  scrollTo(event: Event): void {
    event.preventDefault();
    const link = event.currentTarget as HTMLAnchorElement;
    const sectionId = link.getAttribute("href"); // Grabs "#section1" automatically

    if (sectionId) {
      document.querySelector(sectionId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }

  //---------------
  //  FORMS
  //---------------

  private populateSagaVersionForms() {
    this.sagaVersionForms.clear();
    this.sagaEntry.sagaVersions.forEach((sagaVersion) => {
      this.sagaVersionForms.push(this.createSagaVersionForm(sagaVersion));
    });
  }

  private createSagaVersionForm(sagaVersion?: ISagaVersionVm) {
    const form = new FormGroup({
      trackingId: new FormControl<number>(this.sagaVersionTrackingId++, { nonNullable: true }),
      id: new FormControl<number | null>({ value: sagaVersion ? sagaVersion.id : null, disabled: true }),
      title: new FormControl<string>(sagaVersion ? sagaVersion.title : "", {
        nonNullable: true,
        validators: [Validators.required, this.sagaVersionTitleUnique()],
      }),
      abbreviation: new FormControl<string>(sagaVersion ? sagaVersion.abbreviation : "", {
        nonNullable: true,
        validators: [Validators.required],
      }),
      date: new FormControl<string>(sagaVersion ? this.mapDateToUi(sagaVersion.date) : this.selectADateText, {
        nonNullable: true,
        validators: this.dateNotSelected(),
      }),
      description: new FormControl<string>(sagaVersion ? sagaVersion.description : "", { nonNullable: true }),
      locationFilter: new FormControl<string>("", { nonNullable: true }),
      locationIds: new FormControl<number[]>(sagaVersion ? sagaVersion.locationNames.map((loc) => loc.id) : [], {
        nonNullable: true,
      }),
      characterFilter: new FormControl<string>("", { nonNullable: true }),
      characterIds: new FormControl<number[]>(sagaVersion ? sagaVersion.characterNames.map((char) => char.id) : [], {
        nonNullable: true,
      }),
    });

    form.controls.locationFilter.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.updateLocationFilter(form));

    this.updateLocationFilter(form);

    form.controls.characterFilter.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.updateCharacterFilter(form));

    this.updateCharacterFilter(form);

    return form;
  }

  private populateMsForms() {
    this.msForms.clear();
    this.manuscripts.forEach((ms) => {
      const msForm = this.createMsForm(ms);
      this.configureMsForm(msForm);

      this.msForms.push(msForm);
    });
    //Rebuilding the collection is necessary to avoid stale tracking in the template
    this.updateMsFilter();
  }

  private createMsForm(ms: IMs): FormGroup {
    const msInSaga = this.sagaEntry.manuscripts.find((msDto) => msDto.msId == ms.id);
    const selected = !!msInSaga;

    return new FormGroup({
      trackingId: new FormControl<number>({ value: this.msTrackingId++, disabled: true }),
      msId: new FormControl<number | null>({ value: ms.id, disabled: true }),
      shelfmark: new FormControl<string>({ value: ms.shelfmark, disabled: true }, { nonNullable: true }),
      date: new FormControl<string>({ value: ms.date, disabled: true }, { nonNullable: true }),
      folioNumber: new FormControl<string>(
        { value: msInSaga ? msInSaga.folioNumber : "", disabled: !selected },
        { nonNullable: true, validators: Validators.required },
      ),
      note: new FormControl<string>(
        {
          value: msInSaga?.note ?? "",
          disabled: !selected,
        },
        { nonNullable: true },
      ),
      selected: new FormControl<boolean>(!!msInSaga),
    });
  }

  private configureMsForm(msForm: FormGroup) {
    msForm
      .get("selected")!
      .valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((selected) => {
        const folioNumber = msForm.get("folioNumber");
        const note = msForm.get("note");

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

  //---------------
  //  FIELD LOGIC
  //---------------

  protected openAddEditModal() {
    var addEditModal = document.getElementById("addEditSaga");
    if (addEditModal != null) {
      var modal = Modal.getOrCreateInstance(addEditModal);
      if (modal != null) {
        modal.show();
      }
    }
  }

  protected closeAddEditModal() {
    var addEditModal = document.getElementById("addEditSaga");
    if (addEditModal != null) {
      var modal = Modal.getInstance(addEditModal);
      if (modal != null) {
        modal.hide();
      }
    }
  }

  protected async openDeleteModal() {
    if (!(await this.authService.isAuthenticated())) return;

    var deleteModal = document.getElementById("deleteSaga");
    if (deleteModal != null) {
      var modal = Modal.getOrCreateInstance(deleteModal);
      if (modal != null) {
        modal.show();
      }
    }
  }

  protected closeDeleteModal() {
    var deleteModal = document.getElementById("deleteSaga");
    if (deleteModal != null) {
      var modal = Modal.getInstance(deleteModal);
      if (modal != null) {
        modal.hide();
      }
    }
  }

  protected openCiteModal() {
    var citeModal = document.getElementById("citeSaga");
    if (citeModal != null) {
      var modal = Modal.getOrCreateInstance(citeModal);
      if (modal != null) {
        this.copyButtonClicked = false;
        modal.show();
      }
    }
  }

  protected closeCiteModal() {
    var citeModal = document.getElementById("citeSaga");
    if (citeModal != null) {
      var modal = Modal.getInstance(citeModal);
      if (modal != null) {
        modal.hide();
      }
    }
  }

  protected async copyReference() {
    const richBlob = new Blob([this.citation], { type: "text/html" });
    const plainBlob = new Blob([this.citationFallback], { type: "text/plain" });
    const clipboardItem = new ClipboardItem({
      "text/html": richBlob,
      "text/plain": plainBlob,
    });

    await navigator.clipboard.write([clipboardItem]);
    this.copyButtonClicked = true;
  }

  private initialiseSaga(): ISagaVm {
    return {
      id: null,
      title: "",
      translatedTitle: "",
      pageAuthor: "",
      description: "",
      translated: false,
      published: false,
      sagaVersions: [],
      bibIds: [],
      primarySources: [],
      secondarySources: [],
      manuscripts: [],
    };
  }

  private initialiseSagaVersion(): ISagaVersionVm {
    return {
      id: null,
      title: "",
      abbreviation: "",
      description: "",
      date: SagaDate.UNDEFINED,
      sagaId: 0,
      sagaMotifs: [],
      characterNames: [],
      locationNames: [],
    };
  }

  protected bibChecked(id: number): boolean {
    return this.bibIds.value.includes(id);
  }

  protected toggleBib(id: number) {
    const ids: number[] = this.bibIds.value;

    //If bibIds form includes id, filter it out. If not, add it.
    this.bibIds.setValue(ids.includes(id) ? ids.filter((idsInForm) => idsInForm !== id) : [...ids, id]);
  }

  protected updateBibFilter(searchTerm: string = "") {
    this.filteredBibVms = this.bibVms.filter((bib) => {
      const searchableEntry = normaliseText(
        bib.bibliographyEntry
          .replaceAll("<i>", "")
          .replaceAll("</i>", "")
          .replaceAll("<em>", "")
          .replaceAll("</em>", ""),
      );
      return searchableEntry.toLowerCase().includes(normaliseText(searchTerm));
    });
  }

  protected updateMsFilter(searchTerm: string = "") {
    this.filteredMsForms = this.msForms.controls
      //Maps MS form and its index into object corresponding with filteredMsForms.
      //Index is the second argument of map().
      .map((form, index) => ({ form: form, index: index }))
      //Filter to only include those MS forms whose shelfmark matches query
      .filter((form) => normaliseText(form.form.get("shelfmark")?.value).includes(normaliseText(searchTerm)));
  }

  protected locationChecked(sagaVersionForm: FormGroup, locationId: number) {
    const locationsInForm = sagaVersionForm.get("locationIds")?.value;
    console.log("Location IDs: " + sagaVersionForm.get("locationIds")?.value);
    return locationsInForm ? locationsInForm.includes(locationId) : false;
  }

  protected toggleLocation(sagaVersionForm: FormGroup, locationId: number) {
    const locationsInForm = sagaVersionForm.get("locationIds")?.value as number[];

    if (!locationsInForm) return;

    //If ID is present in form, remove it; otherwise, add it
    sagaVersionForm
      .get("locationIds")
      ?.setValue(
        locationsInForm.includes(locationId)
          ? locationsInForm.filter((id) => id !== locationId)
          : [...locationsInForm, locationId],
      );
  }

  protected updateLocationFilter(locationForm: FormGroup) {
    const trackingId = locationForm.get("trackingId")!.value;
    const searchTerm = normaliseText(locationForm.get("locationFilter")!.value);

    this.filteredLocations.set(
      trackingId,
      this.locations.filter(
        (loc) => normaliseText(loc.name).includes(searchTerm) || normaliseText(loc.translation).includes(searchTerm),
      ),
    );
  }

  protected characterChecked(sagaVersionForm: FormGroup, characterId: number) {
    const charactersInForm = sagaVersionForm.get("characterIds")?.value;
    return charactersInForm ? charactersInForm.includes(characterId) : false;
  }

  protected toggleCharacter(sagaVersionForm: FormGroup, characterId: number) {
    const charactersInForm = sagaVersionForm.get("characterIds")?.value as number[];

    if (!charactersInForm) return;

    //If ID is present in form, remove it; otherwise, add it
    sagaVersionForm
      .get("characterIds")
      ?.setValue(
        charactersInForm.includes(characterId)
          ? charactersInForm.filter((id) => id !== characterId)
          : [...charactersInForm, characterId],
      );
  }

  protected updateCharacterFilter(locationForm: FormGroup) {
    const trackingId = locationForm.get("trackingId")!.value;
    const searchTerm = normaliseText(locationForm.get("characterFilter")!.value);

    this.filteredCharacters.set(
      trackingId,
      this.characters.filter((char) => normaliseText(char.name).includes(searchTerm)),
    );
  }

  protected mapDateToUi(sagaDate: SagaDate) {
    switch (sagaDate) {
      case SagaDate._1200_1250: {
        return "1200-1250";
      }
      case SagaDate._1250_1300: {
        return "1250-1300";
      }
      case SagaDate._1300_1350: {
        return "1300-1350";
      }
      case SagaDate._1350_1400: {
        return "1350-1400";
      }
      case SagaDate._1400_1450: {
        return "1400-1450";
      }
      case SagaDate._1450_1500: {
        return "1450-1500";
      }
      case SagaDate._1500_1550: {
        return "1500-1550";
      }
      default: {
        return this.selectADateText;
      }
    }
  }

  protected mapDateFromUi(sagaDate: string) {
    switch (sagaDate) {
      case "1200-1250": {
        return SagaDate._1200_1250;
      }
      case "1250-1300": {
        return SagaDate._1250_1300;
      }
      case "1300-1350": {
        return SagaDate._1300_1350;
      }
      case "1350-1400": {
        return SagaDate._1350_1400;
      }
      case "1400-1450": {
        return SagaDate._1400_1450;
      }
      case "1450-1500": {
        return SagaDate._1450_1500;
      }
      case "1500-1550": {
        return SagaDate._1500_1550;
      }
      default: {
        return SagaDate.UNDEFINED;
      }
    }
  }

  private fillInputFields() {
    this.editForm.patchValue({
      id: this.sagaEntry.id,
      title: this.sagaEntry.title,
      translatedTitle: this.sagaEntry.translatedTitle,
      pageAuthor: this.sagaEntry.pageAuthor,
      description: this.sagaEntry.description,
      translated: this.sagaEntry.translated,
      published: this.sagaEntry.published,
      bibIds: [...this.sagaEntry.bibIds],
    });

    this.populateMsForms();
    this.populateSagaVersionForms();
  }

  private resetValidators() {
    this.title.updateValueAndValidity();
    this.translatedTitle.updateValueAndValidity();
    this.pageAuthor.updateValueAndValidity();

    this.sagaVersionForms.controls.forEach((control) => {
      control.get("title")?.updateValueAndValidity();
    });
  }

  //---------------
  //  USER CHOICE
  //---------------

  protected togglePublished() {
    this.published.setValue(!this.published.value);
  }

  protected addSagaVersionForm() {
    this.sagaVersionForms.push(this.createSagaVersionForm());
  }

  protected removeSagaVersionForm(i: number) {
    const form = this.sagaVersionForms.at(i);
    const trackingId = form.get("trackingId")!.value;

    this.filteredLocations.delete(trackingId);
    this.filteredCharacters.delete(trackingId);
    this.sagaVersionForms.removeAt(i);
  }

  protected navigateToSagasAllPage() {
    this.closeAddEditModal();
    this.router.navigate([`sagas`]);
  }

  private navigateToSagasSinglePage(id: number) {
    this.closeAddEditModal();
    this.router.navigate([`sagas/${id}`]);
  }

  protected navigateToMotif(motifCode: string) {
    this.router.navigate([`motifs/${motifCode}`]);
  }

  //Can only be called from SagaAll; authentication status has already been checked
  private addSaga() {
    this.getSupportingData();
    this.mode = Mode.ADD;
    this.sagaEntry = this.initialiseSaga();
    this.showValidationErrors = false;
    this.saveAsDraftLoading = false;
    this.publishLoading = false;
    this.addSagaVersionForm();
    this.openAddEditModal();
  }

  protected async editSaga() {
    if (!(await this.authService.isAuthenticated())) return;

    this.mode = Mode.EDIT;
    this.showValidationErrors = false;
    this.saveAsDraftLoading = false;
    this.publishLoading = false;
    this.updateBibFilter();
    this.updateMsFilter();
    this.fillInputFields();
    this.openAddEditModal();
    this.hideAccordion();
  }

  private hideAccordion() {
    const accordions = document.querySelectorAll("#addEditSaga .accordion-collapse");

    accordions.forEach((element) => {
      const accordionInstance = Collapse.getOrCreateInstance(element, { toggle: false });
      if (accordionInstance) accordionInstance.hide();
    });
  }

  protected submitAddOrEdit() {
    this.resetValidators();

    //If only one saga version under saga, set its title to the saga's title.
    if (this.sagaVersionForms.length == 1) {
      this.sagaVersionForms.at(0).get("title")?.setValue(this.title.value);
    }

    if (this.sagaVersionForms.length == 1) {
      this.sagaVersionForms.at(0).get("description")?.setValue("");
    }

    if (this.editForm.valid) {
      if (this.mode === Mode.ADD) {
        this.postSaga();
      } else if (this.mode === Mode.EDIT) {
        this.updateSaga();
      }
    } else {
      this.showValidationErrors = true;
    }
  }

  protected deleteSaga() {
    this.closeDeleteModal();
    if (this.sagaEntry.id) {
      this.sagasService.deleteSaga(this.sagaEntry.id).subscribe({
        next: () => {
          this.sagasService.invalidateCache();
          this.router.navigate([`sagas`]);
        },
        error: (err) => {
          console.log("Error deleting saga: " + JSON.stringify(err));
        },
      });
    }
  }

  //---------------
  //     CRUD
  //---------------

  //FILL VM
  private formToVm() {
    this.sagaEntry.title = this.title.value;
    this.sagaEntry.translatedTitle = this.translatedTitle.value;
    this.sagaEntry.pageAuthor = this.pageAuthor.value;

    //Ugly fix until Quill releases update
    this.sagaEntry.description = this.description.value?.replaceAll(/((?:&nbsp;)*)&nbsp;/g, "$1 ").trim() ?? "";

    this.sagaEntry.translated = this.translated.value;

    this.sagaEntry.published = this.published.value;

    this.sagaEntry.bibIds = [...this.bibIds.value];

    const msFormsRaw = this.msForms.getRawValue();

    this.sagaEntry.manuscripts = msFormsRaw
      .filter((ms) => ms["selected"])
      .map((ms) => ({
        msId: ms["msId"],
        shelfmark: String(ms["shelfmark"]).trim(),
        date: this.manuscripts.find((manuscript) => manuscript.id == ms["msId"])?.date.trim() ?? "",
        folioNumber: String(ms["folioNumber"]).trim(),
        note: String(ms["note"]).trim(),
      }));

    //Fill VM saga versions

    let sagaVersions: ISagaVersionVm[] = [];

    for (var i = 0; i < this.sagaVersionForms.length; i++) {
      const sagaVersionForm = this.sagaVersionForms.controls[i];
      if (!sagaVersionForm) continue;

      const sagaVersion = this.initialiseSagaVersion();

      const sagaVersionFormId = sagaVersionForm.controls["id"];
      if (!sagaVersionFormId) sagaVersion.id = null;
      else sagaVersion.id = sagaVersionFormId.getRawValue();

      const sagaVersionFormTitle = sagaVersionForm.get("title");
      sagaVersion.title = sagaVersionFormTitle ? sagaVersionFormTitle.value.trim() : "";

      const sagaVersionFormAbbreviation = sagaVersionForm.get("abbreviation");
      sagaVersion.abbreviation = sagaVersionFormAbbreviation ? sagaVersionFormAbbreviation.value.trim() : "";

      const sagaVersionFormDescription = sagaVersionForm.get("description");
      sagaVersion.description =
        sagaVersionFormDescription?.value?.replaceAll(/((?:&nbsp;)*)&nbsp;/g, "$1 ").trim() ?? "";

      const sagaVersionFormDate = sagaVersionForm.get("date");
      sagaVersion.date = sagaVersionFormDate ? this.mapDateFromUi(sagaVersionFormDate.value) : SagaDate.UNDEFINED;

      const sagaVersionFormLocationIds: number[] = sagaVersionForm.get("locationIds")?.value ?? [];
      //Gets locations corresponding to IDs; filters out undefines; returns shallow copies
      sagaVersion.locationNames = sagaVersionFormLocationIds
        .map((id) => this.locations.find((loc) => loc.id === id))
        .filter((loc) => loc !== undefined)
        .map((loc) => ({ ...loc }));

      const sagaVersionFormCharacterIds: number[] = sagaVersionForm.get("characterIds")?.value ?? [];
      //Gets locations corresponding to IDs; filters out undefines; returns shallow copies
      sagaVersion.characterNames = sagaVersionFormCharacterIds
        .map((id) => this.characters.find((char) => char.id === id))
        .filter((char) => char !== undefined)
        .map((char) => ({ ...char }));

      sagaVersions.push(sagaVersion);
    }

    this.sagaEntry.sagaVersions = sagaVersions;
  }

  private getSagaTitles(): Observable<ISagaTitleDto[] | null> {
    return this.sagasService.getSagaTitles().pipe(
      tap((titles) => {
        this.sagaTitles = titles;
      }),
      catchError((err) => {
        console.log("error fetching saga titles: " + JSON.stringify(err.error));
        return of(null);
      }),
    );
  }

  private getBibs(): Observable<IBib[] | null> {
    //Create sorted list of bibliography entry VMs
    return this.bibService.getBibEntries().pipe(
      tap((bibEntries) => {
        this.bibVms = [];
        bibEntries.forEach((bib) => this.bibVms.push(this.bibMapper.mapDtoToVm(bib)));
        this.bibVms.sort((a, b) => a.bibliographyEntry.localeCompare(b.bibliographyEntry));
        this.updateBibFilter();
      }),
      catchError((err) => {
        return of(null);
      }),
    );
  }

  private getManuscripts(): Observable<IMs[] | null> {
    return this.msService.getMsEntries().pipe(
      tap((msEntries) => {
        this.manuscripts = msEntries.sort((a, b) => a.shelfmark.localeCompare(b.shelfmark));
        this.sagaEntry.manuscripts.sort((a, b) => a.shelfmark.localeCompare(b.shelfmark));

        this.populateMsForms();
        this.updateMsFilter();
      }),
      catchError((err) => {
        console.log("Error fetching manuscripts: " + JSON.stringify(err.error));
        return of(null);
      }),
    );
  }

  private getCharacterNames(): Observable<ICharacterName[] | null> {
    return this.charactersService.getCharacterNames().pipe(
      tap((characterNames) => {
        this.characters = characterNames.sort((a, b) => a.name.localeCompare(b.name));

        //Filter might have been initialised before characters are fetched; reset here
        this.sagaVersionForms.controls.forEach((form) => this.updateCharacterFilter(form));
      }),
      catchError((err) => {
        console.log("Error fetching character names: " + JSON.stringify(err));
        return of(null);
      }),
    );
  }

  private getLocationNames(): Observable<ILocationName[] | null> {
    return this.locationsService.getLocationNames().pipe(
      tap((locationNames) => {
        this.locations = locationNames.sort((a, b) => a.name.localeCompare(b.name));

        //Filter might have been initialised before locations are fetched; reset here
        this.sagaVersionForms.controls.forEach((form) => this.updateLocationFilter(form));
      }),
      catchError((err) => {
        console.log("Error fetching location names: " + JSON.stringify(err));
        return of(null);
      }),
    );
  }

  //READ
  private getSaga() {
    const idParam = this.route.snapshot.paramMap.get("id");
    const id = this.parameterValid(idParam);

    if (id !== null) {
      //If saga id is valid, get saga
      this.sagasService
        .getSagaById(id)
        .pipe(
          switchMap((receivedEntry) => {
            if (!this.$loggedIn() && !receivedEntry.published) {
              this.navigateToSagasAllPage();
              throw new Error("User not authorised to view page!");
            }

            this.sagaEntry = this.sagaMapper.mapSagaResponseDtoToVm(receivedEntry);
            this.pageTitle.setTitle("RiddaraDB - " + this.sagaEntry.title);
            this.setCitation();

            return this.getSupportingData();
          }),
        )
        .subscribe({
          next: () => {
            this.initialising = false;
          },
          error: (err) => {
            console.log("Error fetching data: " + JSON.stringify(err.error));
            this.navigateToSagasAllPage();
          },
        });
    } else {
      console.log("Parameter is incorrect");
      this.navigateToSagasAllPage();
    }
  }

  private setCitation() {
    this.citation =
      `${this.sagaEntry.pageAuthor}, <i>${this.sagaEntry.title}</i>, ` +
      `<i>RiddaraDB: Database of Medieval Scandinavian Romance</i>, ed. Tom Grant and Jonathan Y. H. Hui. ` +
      `Last accessed: ${this.date}.`;
    this.citationFallback =
      `${this.sagaEntry.pageAuthor}, ${this.sagaEntry.title}, ` +
      `RiddaraDB: Database of Medieval Scandinavian Romance, ed. Tom Grant and Jonathan Y. H. Hui. ` +
      `Last accessed: ${this.date}.`;
  }

  private getSupportingData(): Observable<unknown> {
    return forkJoin({
      sagaTitles: this.getSagaTitles(),
      bibs: this.getBibs(),
      manuscripts: this.getManuscripts(),
      characters: this.getCharacterNames(),
      locations: this.getLocationNames(),
    });
  }

  private parameterValid(param: string | null): number | null {
    if (param !== null && /^\d+$/.test(param) && Number.isSafeInteger(Number(param)) && Number(param) > 0) {
      return Number(param);
    } else {
      return null;
    }
  }

  //POST
  private postSaga() {
    this.formToVm();

    this.sagaEntry.published ? (this.publishLoading = true) : (this.saveAsDraftLoading = true);
    this.sagasService.postSaga(this.sagaMapper.mapSagaVmToRequestDto(this.sagaEntry)).subscribe({
      next: (receivedSaga) => {
        this.sagasService.invalidateCache();
        this.saveAsDraftLoading = false;
        this.publishLoading = false;
        this.navigateToSagasSinglePage(receivedSaga.id);
      },
      error: (err: HttpErrorResponse) => {
        this.closeAddEditModal();
        this.saveAsDraftLoading = false;
        this.publishLoading = false;
        console.log("Problem with posting saga: " + JSON.stringify(err.error));
      },
    });
  }

  //UPDATE
  private updateSaga() {
    this.formToVm();
    this.sagaEntry.published ? (this.publishLoading = true) : (this.saveAsDraftLoading = true);

    this.sagasService.putSaga(this.sagaMapper.mapSagaVmToRequestDto(this.sagaEntry)).subscribe({
      next: (receivedSaga) => {
        this.sagasService.invalidateCache();
        this.saveAsDraftLoading = false;
        this.publishLoading = false;
        this.closeAddEditModal();
        console.log("Saved successfully! " + receivedSaga);
        this.sagaEntry = this.sagaMapper.mapSagaResponseDtoToVm(receivedSaga);
        this.sagaEntry.manuscripts.sort((a, b) => a.shelfmark.localeCompare(b.shelfmark));
      },
      error: (err) => {
        this.saveAsDraftLoading = false;
        this.publishLoading = false;
        this.closeAddEditModal();
        console.log("Problem with saving: " + JSON.stringify(err.error));
      },
    });
  }

  //---------------
  // CUSTOM VALIDATION
  //---------------

  private sagaTitleUnique(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = String(control.value ?? "")
        .trim()
        .toLowerCase();

      if (!value) {
        return null;
      }

      const duplicate = this.sagaTitles.find(
        (saga) => saga.title.trim().toLowerCase() === value && saga.id !== this.sagaEntry.id,
      );

      return duplicate ? { sagaTitleNotUnique: true } : null;
    };
  }

  private sagaVersionTitleUnique(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = String(control.value ?? "")
        .trim()
        .toLowerCase();

      if (!value) {
        return null;
      }

      //Checks whether the user has entered a title which is already assigned to a
      //DIFFERENT saga in the database
      const duplicateTitleInSaga = this.sagaEntry.sagaVersions.find(
        (saga) => saga.title.trim().toLowerCase() === value && saga.id !== control.parent?.get("id")?.value,
      );

      //Checks whether the user has entered a title which is already assigned
      //to a saga within the form
      const trackingId = control.parent?.get("trackingId")?.value;
      const duplicateTitleInForm = this.sagaVersionForms.controls.find((versionControl) => {
        const versionControlTitle = String(versionControl.get("title")?.value ?? "")
          .trim()
          .toLowerCase();

        return versionControl.get("trackingId")?.value !== trackingId && versionControlTitle === value;
      });

      return duplicateTitleInSaga || duplicateTitleInForm ? { sagaVersionTitleNotUnique: true } : null;
    };
  }

  private dateNotSelected(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;

      if (!value) {
        return null;
      }

      if (value === this.selectADateText) {
        return { dateNotSelected: true };
      } else {
        return null;
      }
    };
  }
}
