import {
  FormGroup,
  FormControl,
  AbstractControl,
  ValidationErrors,
  ReactiveFormsModule,
  Validators,
  ValidatorFn,
} from "@angular/forms";
import { Component, computed, DestroyRef, inject } from "@angular/core";
import { RouterModule, ActivatedRoute, Router, RouterLink } from "@angular/router";
import { Modal } from "bootstrap";
import { Mode } from "../../shared/Enums";
import { BibService } from "../common/bib.service";
import { IBib, PublicationType } from "../common/IBib";
import { editFormConfigs } from "../common/bib.config";
import { SagaService } from "../../sagas/common/saga.service";
import { QuillModule } from "ngx-quill";
import { CommonModule } from "@angular/common";
import { BibMapper } from "../common/bib.mapper";
import { IBibVm } from "../common/IBibVm";
import { ISagaTitleDto } from "../../sagas/common/ISagaTitleDto";
import { PageHeader } from "../../page-header/page-header";
import { AuthService } from "../../auth/auth.service";
import { HttpErrorResponse } from "@angular/common/http";
import { debounceTime, distinctUntilChanged } from "rxjs";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

@Component({
  selector: "app-bibs",
  imports: [CommonModule, RouterModule, ReactiveFormsModule, QuillModule, PageHeader, RouterLink],
  templateUrl: "./bib-single.html",
})
export class BibSingle {
  private bibService = inject(BibService);
  private sagaService = inject(SagaService);
  private bibMapper = inject(BibMapper);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  protected $loggedIn = computed(() => this.authService.$loggedIn());
  protected $isAdmin = computed(() => this.authService.$isAdmin());

  private urlPattern =
    /^https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{2,24}\b(?:[-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;

  protected publicationTypesUi: string[] = [];

  protected readonly PublicationType = PublicationType;
  protected readonly Mode = Mode;
  protected mode: Mode = Mode.NONE;

  protected activeBib: IBib = this.initialiseBib();
  protected activeBibVm: IBibVm = this.initialiseBibVm();

  protected sagas: ISagaTitleDto[] = [];
  protected filteredSagas: ISagaTitleDto[] = [];
  protected attachedSagas: ISagaTitleDto[] = [];

  protected defaultPublicationTypeOption: string = "Select publication type:";

  protected initialising: boolean = false;
  protected loading: boolean = false;

  //Stored references to custom validation functions
  private readonly authorsEditorsTranslatorsProvidedRef = this.authorsEditorsTranslatorsProvided();
  private readonly authorOrEditorProvidedRef = this.authorOrEditorProvided();
  private readonly validNumberRef = this.validNumber();
  private readonly validPageNumberRef = this.validPageNumber();

  protected editForm = new FormGroup(
    {
      type: new FormControl<string>(this.defaultPublicationTypeOption, {
        nonNullable: true,
      }),
      authors: new FormControl<string>("", { nonNullable: true }),
      editors: new FormControl<string>("", { nonNullable: true }),
      translators: new FormControl<string>("", { nonNullable: true }),
      title: new FormControl<string>("", { nonNullable: true }),
      url: new FormControl<string>("", { nonNullable: true }),
      bookEditors: new FormControl<string>("", { nonNullable: true }),
      book: new FormControl<string>("", { nonNullable: true }),
      bookSeries: new FormControl<string>("", { nonNullable: true }),
      volume: new FormControl<string>("", { nonNullable: true }),
      numOfVolumes: new FormControl<string>("", { nonNullable: true }),
      placeOfPublication: new FormControl<string>("", { nonNullable: true }),
      publisher: new FormControl<string>("", { nonNullable: true }),
      publicationYear: new FormControl<string>("", { nonNullable: true }),
      pageNumbers: new FormControl<string>("", { nonNullable: true }),
      recommended: new FormControl<boolean>(false, { nonNullable: true }),
      description: new FormControl<string>("", { nonNullable: true }),
      sagaFilter: new FormControl<string>("", { nonNullable: true }),
      sagaIds: new FormControl<number[]>([], { nonNullable: true }),
    },
    [this.authorsEditorsTranslatorsProvidedRef, this.authorOrEditorProvidedRef],
  );

  protected showValidationErrors: boolean = false;

  //CONFIG RECORDS FOR EDITFORM
  protected editFormConfig = {
    includeAuthors: false,
    includeEditors: false,
    includeTranslators: false,
    includeTitle: false,
    includeUrl: false,
    includeBookEditors: false,
    includeBook: false,
    includeBookSeries: false,
    includeVolume: false,
    includeNumOfVolumes: false,
    includePlaceOfPublication: false,
    includePublisher: false,
    includePublicationYear: false,
    includePageNumbers: false,
    includeRecommended: false,
    includeDescription: false,
    includeSagas: false,

    requireAuthorsEditorsTranslators: false,
    requireAuthorOrEditor: false,
    requireAuthors: false,
    requireEditors: false,
    requireTranslators: false,
    requireTitle: false,
    requireUrl: false,
    requireBookEditors: false,
    requireBook: false,
    requirePlaceOfPublication: false,
    requirePublisher: false,
    requirePublicationYear: false,
    requirePageNumbers: false,

    titleHasItalics: false,
  };

  //GETTERS FOR EDITFORM
  protected get type(): FormControl<string> {
    return this.editForm.controls.type;
  }
  protected get authors(): FormControl<string> {
    return this.editForm.controls.authors;
  }
  protected get editors(): FormControl<string> {
    return this.editForm.controls.editors;
  }
  protected get translators(): FormControl<string> {
    return this.editForm.controls.translators;
  }
  protected get title(): FormControl<string> {
    return this.editForm.controls.title;
  }
  protected get url(): FormControl<string> {
    return this.editForm.controls.url;
  }
  protected get bookEditors(): FormControl<string> {
    return this.editForm.controls.bookEditors;
  }
  protected get book(): FormControl<string> {
    return this.editForm.controls.book;
  }
  protected get bookSeries(): FormControl<string> {
    return this.editForm.controls.bookSeries;
  }
  protected get volume(): FormControl<string> {
    return this.editForm.controls.volume;
  }
  protected get numOfVolumes(): FormControl<string> {
    return this.editForm.controls.numOfVolumes;
  }
  protected get placeOfPublication(): FormControl<string> {
    return this.editForm.controls.placeOfPublication;
  }
  protected get publisher(): FormControl<string> {
    return this.editForm.controls.publisher;
  }
  protected get publicationYear(): FormControl<string> {
    return this.editForm.controls.publicationYear;
  }
  protected get pageNumbers(): FormControl<string> {
    return this.editForm.controls.pageNumbers;
  }
  protected get recommended(): FormControl<boolean> {
    return this.editForm.controls.recommended;
  }
  protected get description(): FormControl<string> {
    return this.editForm.controls.description;
  }
  protected get sagaFilter(): FormControl<string> {
    return this.editForm.controls.sagaFilter;
  }
  protected get sagaIds(): FormControl<number[]> {
    return this.editForm.controls.sagaIds;
  }

  ngOnInit() {
    this.initialise();
    this.parseParams();
  }

  private parseParams() {
    const mode = this.route.snapshot.paramMap.get("mode");
    const idParam = this.route.snapshot.paramMap.get("id");
    const id = this.parameterValid(idParam);

    //ADD MODE
    if (mode == "add") {
      this.getSagas();
      this.addBib();
    }
    //If parameter is not null and not empty/decimal...
    else if (id) {
      this.initialising = true;
      this.bibService.getBibEntryById(id).subscribe({
        next: (receivedEntry) => {
          this.activeBib = receivedEntry;
          this.activeBibVm = this.bibMapper.mapDtoToVm(this.activeBib, true);
          this.getSagas();
        },
        error: (err: HttpErrorResponse) => {
          this.initialising = false;
          console.log("Error encountered retrieving bibliography entry: " + JSON.stringify(err.error));
          this.navigateToBibAllPage();
        },
      });
    } else {
      console.log("parameter is incorrect");
      this.navigateToBibAllPage();
    }
  }

  private parameterValid(param: string | null): number | null {
    if (param !== null && /^\d+$/.test(param) && Number.isSafeInteger(Number(param)) && Number(param) > 0) {
      return Number(param);
    } else {
      return null;
    }
  }

  private getSagas() {
    this.sagaService.getSagaTitles().subscribe({
      next: (sagas) => {
        this.initialising = false;
        this.sagas = [];
        sagas.forEach((saga) => this.sagas.push(saga));
        this.sagas.sort((a, b) => a.title.localeCompare(b.title));

        if (this.$loggedIn()) {
          this.attachedSagas = this.sagas.filter((saga) => this.activeBib.sagaIds.includes(saga.id));
        } else {
          this.attachedSagas = this.sagas.filter((saga) => this.activeBib.sagaIds.includes(saga.id) && saga.published);
        }

        this.updateSagaFilter();
      },
      error: (err) => {
        "Error fetching sagas: " + JSON.stringify(err);
      },
    });
  }

  //---------------
  //  FIELD LOGIC
  //---------------

  private initialiseBib(): IBib {
    return {
      id: null,
      publicationType: PublicationType.UNDEFINED,
      authors: "",
      editors: "",
      translators: "",
      title: "",
      url: "",
      bookEditors: "",
      book: "",
      bookSeries: "",
      volume: "",
      numOfVolumes: "",
      placeOfPublication: "",
      publisher: "",
      publicationYear: "",
      pageNumbers: "",
      sagaIds: [],
      recommended: false,
      description: "",
    };
  }

  private initialiseBibVm(): IBibVm {
    return {
      id: 0,
      publicationType: PublicationType.UNDEFINED,
      primarySource: false,
      recommended: false,
      description: "",
      bibliographyEntry: "",
    };
  }

  private initialise() {
    //Populate array with strings from backend enum
    for (let publicationType of Object.values(PublicationType)) {
      this.publicationTypesUi.push(this.convertEnumToUi(publicationType));
    }
    //Remove 'undefined' entry
    this.publicationTypesUi.shift();

    this.type.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (publicationType) => {
        //Set up config and validation for chosen publication type on form change
        this.setConfig(this.convertUiToEnum(publicationType));
        this.setUpValidation();

        //On publication type switch, remove formatting from title if the publication type doesn't support it
        if (!this.editFormConfig.titleHasItalics) {
          const strippedTitle = this.title.value
            .replace(/<[^>]*>/g, "")
            .replace(/&nbsp;/gi, " ")
            .trim();
          this.title.setValue(strippedTitle);
        }
      },
    });

    this.sagaFilter.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (value) => this.updateSagaFilter(value ? String(value).trim().toLowerCase() : ""),
      });
  }

  private updateSagaFilter(searchTerm: string = "") {
    this.filteredSagas = this.sagas.filter((saga) => saga.title.toLowerCase().includes(searchTerm.toLowerCase()));
  }

  private setConfig(publicationType: PublicationType) {
    switch (publicationType) {
      case PublicationType.UNDEFINED:
        this.editFormConfig = editFormConfigs[PublicationType.UNDEFINED];
        break;
      case PublicationType.JOURNAL_ARTICLE:
        this.editFormConfig = editFormConfigs[PublicationType.JOURNAL_ARTICLE];
        break;
      case PublicationType.BOOK_CHAPTER:
        this.editFormConfig = editFormConfigs[PublicationType.BOOK_CHAPTER];
        break;
      case PublicationType.EDITION:
        this.editFormConfig = editFormConfigs[PublicationType.EDITION];
        break;
      case PublicationType.TRANSLATION:
        this.editFormConfig = editFormConfigs[PublicationType.TRANSLATION];
        break;
      case PublicationType.MONOGRAPH:
        this.editFormConfig = editFormConfigs[PublicationType.MONOGRAPH];
        break;
      case PublicationType.EDITED_COLLECTION:
        this.editFormConfig = editFormConfigs[PublicationType.EDITED_COLLECTION];
        break;
      case PublicationType.THESIS:
        this.editFormConfig = editFormConfigs[PublicationType.THESIS];
        break;
      case PublicationType.WEBSITE:
        this.editFormConfig = editFormConfigs[PublicationType.WEBSITE];
        break;
      case PublicationType.OTHER:
        this.editFormConfig = editFormConfigs[PublicationType.OTHER];
        break;
      default:
        console.log("Error in validation setup!");
    }
  }

  private setUpValidation() {
    this.showValidationErrors = false;

    //Optional validators
    if (this.editFormConfig.includeUrl) {
      this.url.addValidators(Validators.pattern(this.urlPattern));
    } else {
      this.url.removeValidators(Validators.pattern(this.urlPattern));
    }

    if (this.editFormConfig.includeVolume) {
      this.volume.addValidators(this.validNumberRef);
    } else {
      this.volume.removeValidators(this.validNumberRef);
    }

    if (this.editFormConfig.includeNumOfVolumes) {
      this.numOfVolumes.addValidators(this.validNumberRef);
    } else {
      this.numOfVolumes.removeValidators(this.validNumberRef);
    }

    if (this.editFormConfig.includePageNumbers) {
      this.pageNumbers.addValidators(this.validPageNumberRef);
    } else {
      this.pageNumbers.removeValidators(this.validPageNumberRef);
    }

    if (this.editFormConfig.includePublicationYear) {
      this.publicationYear.addValidators(Validators.pattern(/^\d{4}(?:[-\u2013]\d{1,4})?$/));
    } else {
      this.publicationYear.removeValidators(Validators.pattern(/^\d{4}(?:[-\u2013]\d{1,4})?$/));
    }

    //Required validators
    if (this.editFormConfig.requireAuthorsEditorsTranslators) {
      this.editForm.addValidators(this.authorsEditorsTranslatorsProvidedRef);
    } else {
      this.editForm.removeValidators(this.authorsEditorsTranslatorsProvidedRef);
    }

    if (this.editFormConfig.requireAuthorOrEditor) {
      this.editForm.addValidators(this.authorOrEditorProvidedRef);
    } else {
      this.editForm.removeValidators(this.authorOrEditorProvidedRef);
    }

    if (this.editFormConfig.requireAuthors) {
      this.authors.addValidators(Validators.required);
    } else this.authors.removeValidators(Validators.required);

    if (this.editFormConfig.requireEditors) {
      this.editors.addValidators(Validators.required);
    } else {
      this.editors.removeValidators(Validators.required);
    }

    if (this.editFormConfig.requireTranslators) {
      this.translators.addValidators(Validators.required);
    } else {
      this.translators.removeValidators(Validators.required);
    }

    if (this.editFormConfig.requireTitle) {
      this.title.addValidators(Validators.required);
    } else {
      this.title.removeValidators(Validators.required);
    }

    if (this.editFormConfig.requireUrl) {
      this.url.addValidators(Validators.required);
    } else {
      this.url.removeValidators(Validators.required);
    }

    if (this.editFormConfig.requireBookEditors) {
      this.bookEditors.addValidators(Validators.required);
    } else {
      this.bookEditors.removeValidators(Validators.required);
    }

    if (this.editFormConfig.requireBook) {
      this.book.addValidators(Validators.required);
    } else {
      this.book.removeValidators(Validators.required);
    }

    if (this.editFormConfig.requirePlaceOfPublication) {
      this.placeOfPublication.addValidators(Validators.required);
    } else {
      this.placeOfPublication.removeValidators(Validators.required);
    }

    if (this.editFormConfig.requirePublisher) {
      this.publisher.addValidators(Validators.required);
    } else {
      this.publisher.removeValidators(Validators.required);
    }

    if (this.editFormConfig.requirePublicationYear) {
      this.publicationYear.addValidators(Validators.required);
    } else {
      this.publicationYear.removeValidators(Validators.required);
    }

    if (this.editFormConfig.requirePageNumbers) {
      this.pageNumbers.addValidators(Validators.required);
    } else {
      this.pageNumbers.removeValidators(Validators.required);
    }

    this.editForm.updateValueAndValidity();
  }

  protected convertEnumToUi(publicationType: PublicationType) {
    return (String(publicationType).charAt(0) + String(publicationType.slice(1).toLowerCase())).replace("_", " ");
  }

  protected convertUiToEnum(publicationType: string) {
    return publicationType.toUpperCase().replace(" ", "_") as PublicationType;
  }

  //---------------
  //  USER CHOICE
  //---------------

  protected sagaChecked(id: number): boolean {
    return this.sagaIds.value.includes(id);
  }

  protected toggleSaga(id: number) {
    const ids: number[] = this.sagaIds.value;

    //If sagaIds form includes id, filter it out. If not, add it.
    this.sagaIds.setValue(ids.includes(id) ? ids.filter((idsInForm) => idsInForm !== id) : [...ids, id]);
  }

  protected addBib() {
    this.mode = Mode.ADD;
    this.activeBib = this.initialiseBib();
    this.loading = false;
    this.updateSagaFilter();
    this.openAddEditModal();
  }

  protected async editBib() {
    if (!(await this.authService.isAuthenticated())) return;

    this.mode = Mode.EDIT;
    this.loading = false;
    this.updateSagaFilter();
    this.openAddEditModal();

    //Shouldn't be possible
    if (this.activeBib.publicationType === PublicationType.UNDEFINED) {
      this.type.reset();
    } else {
      this.type.setValue(this.convertEnumToUi(this.activeBib.publicationType));
    }

    this.fillForm();
  }

  protected openAddEditModal() {
    var editAddModal = document.getElementById("editAddBib");
    if (editAddModal != null) {
      var modal = Modal.getOrCreateInstance(editAddModal);
      modal?.show();
    }
  }

  protected closeAddEditModal() {
    var editAddModal = document.getElementById("editAddBib");
    if (editAddModal != null) {
      var modal = Modal.getInstance(editAddModal);
      modal?.hide();
    }
  }

  protected async openDeleteModal() {
    if (!(await this.authService.isAuthenticated())) return;

    var deleteModal = document.getElementById("deleteBib");
    if (deleteModal != null) {
      var modal = Modal.getOrCreateInstance(deleteModal);
      modal?.show();
    }
  }

  protected closeDeleteModal() {
    var deleteModal = document.getElementById("deleteBib");
    if (deleteModal != null) {
      var modal = Modal.getInstance(deleteModal);
      modal?.hide();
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

  protected submitAddOrEdit() {

    //Cleans URL before validation
    if (this.editFormConfig.includeUrl && this.url.value){
      this.url.setValue(this.cleanUrl(this.url.value));
    }

    //Updates the value and validity of all form controls in the edit form;
    //updating the FormGroup alone is not sufficient.
    Object.values(this.editForm.controls).forEach((formControl) => {
      formControl.updateValueAndValidity();
    });

    // console.log("Title errors: " + JSON.stringify(this.title.errors));
    // console.log("Author errors: " + JSON.stringify(this.authors.errors));
    // console.log("Editor errors: " + JSON.stringify(this.editors.errors));
    // console.log("Translator errors: " + JSON.stringify(this.translators.errors));
    // console.log("Book title errors: " + JSON.stringify(this.book.errors));
    // console.log("Book editor errors: " + JSON.stringify(this.bookEditors.errors));
    // console.log("Book series errors: " + JSON.stringify(this.bookSeries.errors));
    // console.log("URL errors: " + JSON.stringify(this.url.errors));
    // console.log("PoP errors: " + JSON.stringify(this.placeOfPublication.errors));
    // console.log("Publisher errors: " + JSON.stringify(this.publisher.errors));
    // console.log("YoP errors: " + JSON.stringify(this.publicationYear.errors));

    this.editForm.updateValueAndValidity();

    if (this.editForm.valid) {
      if (this.mode === Mode.ADD) {
        this.postBib();
      }

      if (this.mode === Mode.EDIT) {
        this.updateBib();
      }
    } else {
      this.showValidationErrors = true;
    }
  }

  private fillForm() {
    //When editing an existing entry, this function populates the relevant fields.
    //Fields not required for the given publication type are reset to their initial
    //values to avoid potential validation errors/unnecessary data being persisted
    //in the DB.
    this.editFormConfig.includeAuthors ? this.authors.setValue(this.activeBib.authors) : this.authors.reset();
    this.editFormConfig.includeEditors ? this.editors.setValue(this.activeBib.editors) : this.editors.reset();
    this.editFormConfig.includeTranslators
      ? this.translators.setValue(this.activeBib.translators)
      : this.translators.reset();
    this.editFormConfig.includeTitle ? this.title.setValue(this.activeBib.title) : this.title.reset();
    this.editFormConfig.includeUrl ? this.url.setValue(this.activeBib.url) : this.url.reset();
    this.editFormConfig.includeBookEditors
      ? this.bookEditors.setValue(this.activeBib.bookEditors)
      : this.bookEditors.reset();
    this.editFormConfig.includeBook ? this.book.setValue(this.activeBib.book) : this.book.reset();
    this.editFormConfig.includeBookSeries
      ? this.bookSeries.setValue(this.activeBib.bookSeries)
      : this.bookSeries.reset();
    this.editFormConfig.includeVolume ? this.volume.setValue(this.activeBib.volume) : this.volume.reset();
    this.editFormConfig.includeNumOfVolumes
      ? this.numOfVolumes.setValue(this.activeBib.numOfVolumes)
      : this.numOfVolumes.reset();
    this.editFormConfig.includePlaceOfPublication
      ? this.placeOfPublication.setValue(this.activeBib.placeOfPublication)
      : this.placeOfPublication.reset();
    this.editFormConfig.includePublisher ? this.publisher.setValue(this.activeBib.publisher) : this.publisher.reset();
    this.editFormConfig.includePublicationYear
      ? this.publicationYear.setValue(this.activeBib.publicationYear)
      : this.publicationYear.reset();
    this.editFormConfig.includePageNumbers
      ? this.pageNumbers.setValue(this.activeBib.pageNumbers)
      : this.pageNumbers.reset();
    this.editFormConfig.includeRecommended
      ? this.recommended.setValue(this.activeBib.recommended)
      : this.recommended.reset();
    this.editFormConfig.includeDescription
      ? this.description.setValue(this.activeBib.description)
      : this.description.reset();
    this.editFormConfig.includeSagas ? this.sagaIds.setValue(this.activeBib.sagaIds) : this.sagaIds.reset();
  }

  private fillBibDto() {
    //Fills the DTO with relevant data for persisting to the DB. Irrelevant fields
    //for the given publication type are set to their default values so that
    //only relevant data is persisted.
    this.activeBib.publicationType = this.convertUiToEnum(this.type.value);

    if (this.editFormConfig.includeAuthors) this.activeBib.authors = this.authors.value.trim();
    else this.activeBib.authors = this.authors.defaultValue;

    if (this.editFormConfig.includeEditors) this.activeBib.editors = this.editors.value.trim();
    else this.activeBib.editors = this.editors.defaultValue;

    if (this.editFormConfig.includeTranslators) this.activeBib.translators = this.translators.value.trim();
    else this.activeBib.translators = this.translators.defaultValue;

    if (this.editFormConfig.includeTitle && this.title.value) {
      let title = this.title.value
        //removes space characters and <p> tags
        .replaceAll(/<\/?p[^>]*>/g, "")
        .replaceAll(/((?:&nbsp;)*)&nbsp;/g, "$1 ")
        .trim();
      //To trim Quill input if it's too long
      if (title.length > 255) {
        title = title.substring(0, 255);
      }
      this.activeBib.title = title;
    } else this.activeBib.title = this.title.defaultValue;

    if (this.editFormConfig.includeUrl) this.activeBib.url = this.url.value.trim();
    else this.activeBib.url = this.url.defaultValue;

    if (this.editFormConfig.includeBookEditors) this.activeBib.bookEditors = this.bookEditors.value.trim();
    else this.activeBib.bookEditors = this.bookEditors.defaultValue;

    if (this.editFormConfig.includeBook) this.activeBib.book = this.book.value.trim();
    else this.activeBib.book = this.book.defaultValue;

    if (this.editFormConfig.includeBookSeries) this.activeBib.bookSeries = this.bookSeries.value.trim();
    else this.activeBib.bookSeries = this.bookSeries.defaultValue;

    if (this.editFormConfig.includeVolume) this.activeBib.volume = this.volume.value.trim();
    else this.activeBib.volume = this.volume.defaultValue;

    if (this.editFormConfig.includeNumOfVolumes) this.activeBib.numOfVolumes = this.numOfVolumes.value.trim();
    else this.activeBib.numOfVolumes = this.numOfVolumes.defaultValue;

    if (this.editFormConfig.includePlaceOfPublication)
      this.activeBib.placeOfPublication = this.placeOfPublication.value.trim();
    else this.activeBib.placeOfPublication = this.placeOfPublication.defaultValue;

    if (this.editFormConfig.includePublisher) this.activeBib.publisher = this.publisher.value.trim();
    else this.activeBib.publisher = this.publisher.defaultValue;

    if (this.editFormConfig.includePublicationYear) this.activeBib.publicationYear = this.publicationYear.value.trim();
    else this.activeBib.publicationYear = this.publicationYear.defaultValue;

    if (this.editFormConfig.includePageNumbers)
      this.activeBib.pageNumbers = this.pageNumbers.value.replaceAll("-", "\u2013").trim();
    else this.activeBib.pageNumbers = this.pageNumbers.defaultValue;

    if (this.editFormConfig.includeRecommended) this.activeBib.recommended = this.recommended.value;
    else this.activeBib.recommended = this.recommended.defaultValue;

    if (this.editFormConfig.includeDescription && this.description.value) {
      //Quill replaces all empty spaces with the character &nbsp;. This causes the
      //string in innerHTML to be treated as one line, which causes it to run off
      //the page. This is a fix.
      this.activeBib.description = this.description.value.replaceAll(/((?:&nbsp;)*)&nbsp;/g, "$1 ").trim();
    } else {
      this.activeBib.description = this.description.defaultValue;
    }

    if (this.editFormConfig.includeSagas) this.activeBib.sagaIds = this.sagaIds.value;
    else this.activeBib.sagaIds = this.sagaIds.defaultValue;
  }

  private navigateToBibEntryPage(id: number) {
    this.router.navigate([`bib/${id}`]);
  }

  protected navigateToBibAllPage() {
    this.closeAddEditModal();
    this.router.navigate([`bib`]);
  }

  //---------------
  //  CRUD
  //---------------

  //CREATE
  private postBib() {
    this.loading = true;
    this.fillBibDto();
    this.bibService.postBib(this.activeBib).subscribe({
      next: (receivedBib) => {
        this.loading = false;
        this.closeAddEditModal();
        console.log("bib posted: " + receivedBib);
        if (receivedBib.id != null) this.navigateToBibEntryPage(receivedBib.id);
      },
      error: (err) => {
        console.log("Error with posting bib entry: " + JSON.stringify(err));
        this.closeAddEditModal();
        this.loading = false;
      },
    });
  }

  //UPDATE
  private updateBib() {
    this.loading = true;
    this.fillBibDto();
    this.bibService.putBib(this.activeBib).subscribe({
      next: (receivedBib) => {
        this.loading = false;
        this.closeAddEditModal();
        console.log("bibliography entry updated; sagas got from backend: " + receivedBib.sagaIds);
        this.activeBib = receivedBib;
        this.activeBibVm = this.bibMapper.mapDtoToVm(this.activeBib);

        this.attachedSagas = this.sagas.filter((saga) => this.activeBib.sagaIds.includes(saga.id));
      },
      error: (err) => {
        this.closeAddEditModal();
        this.loading = false;
        console.log("Error updating bib: " + JSON.stringify(err));
      },
    });
  }

  protected deleteBib() {
    this.closeDeleteModal();

    if (this.activeBib.id != null) {
      this.bibService.deleteBib(this.activeBib.id).subscribe({
        next: () => {
          this.navigateToBibAllPage();
        },
        error: (err) => console.log("problem with deleting: " + JSON.stringify(err)),
      });
    }
  }

  //---------------
  //  CUSTOM VALIDATION
  //---------------

  private authorsEditorsTranslatorsProvided(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;

      if (value.authors.trim() !== "" || value.editors.trim() !== "" || value.translators.trim() !== "") {
        return null;
      } else {
        return { authorsEditorsTranslatorsNotProvided: true };
      }
    };
  }

  private authorOrEditorProvided(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;

      if ((value.authors.trim() !== "" || value.editors.trim() !== "")
        && !(value.authors.trim() !== "" && value.editors.trim())) {
        return null;
      } else {
        return { authorOrEditorNotProvided: true };
      }
    };
  }

  private validNumber(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;

      if (!value || (/^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0)) {
        return null;
      } else {
        return { numericError: true };
      }
    };
  }

  private validPageNumber(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      const pageRangePattern = /^[0-9]\d*[-\u2013][0-9]\d*$/;

      if (
        !value ||
        (/^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0) ||
        pageRangePattern.test(value)
      ) {
        return null;
      } else {
        return { pageNumError: true };
      }
    };
  }
}
