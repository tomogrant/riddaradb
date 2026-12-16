import { TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap } from "@angular/router";
import { BibSingle } from "./bib-single";
import { BibService } from "../common/bib.service";
import { IBib, PublicationType } from "../common/IBib";
import { of } from "rxjs";
import { SagaService } from "../../sagas/common/saga.service";
import { ISagaTitleDto } from "../../sagas/common/ISagaTitleDto";
import { AuthService } from "../../auth/auth.service";
import { signal } from "@angular/core";
import { SagaDate } from "../../sagas/common/SagaDate";

describe("BibSingle", () => {
  let activatedRouteMock: any;

  let authServiceMock = {
    $loggedIn: signal(true),
    isAuthenticated: async () => true,
  };

  let bib: IBib = {
    id: 1,
    publicationType: PublicationType.MONOGRAPH,
    authors: "Grant, T.",
    editors: "",
    translators: "",
    title: "Title",
    url: "",
    bookEditors: "",
    book: "",
    bookSeries: "Book series",
    volume: "1",
    numOfVolumes: "1",
    placeOfPublication: "Cambridge",
    publisher: "Cambridge University Press",
    publicationYear: "2026",
    pageNumbers: "",
    sagaIds: [],
    recommended: false,
    description: "Description",
  };

  let saga: ISagaTitleDto = {
    id: 1,
    title: "Example saga title",
    translatedTitle: "Translated title",
    earliestMsDate: SagaDate._1200_1250,
    published: true,
  };

  let sagas: ISagaTitleDto[] = [saga];

  //Executed before each it() test
  beforeEach(async () => {
    //Sets up the activated route to be provided to the TestBed
    activatedRouteMock = {
      snapshot: {
        paramMap: convertToParamMap({}),
      },
    };

    //Initialisations
    activatedRouteMock.snapshot.paramMap = convertToParamMap({ id: "1" });
    authServiceMock.$loggedIn.set(true);

    //Sets up the mock BibService instance to be passed to the TestBed
    const bibServiceSpy = jasmine.createSpyObj<BibService>(["getBibEntryById", "putBib", "postBib", "deleteBib"]);
    //When the bib service's getBibEntryById function is called, return the bib entry defined above
    bibServiceSpy.getBibEntryById.and.returnValue(of(bib));
    bibServiceSpy.postBib.and.returnValue(of(bib));
    bibServiceSpy.putBib.and.returnValue(of(bib));
    bibServiceSpy.deleteBib.and.returnValue(of(null));

    //Sets up the mock SagaService instance to be passed to the TestBed
    const sagaServiceSpy = jasmine.createSpyObj<SagaService>(["getSagaTitles"]);
    //When the saga service's getSagaTitles function is called, return the list of sagas defined above
    sagaServiceSpy.getSagaTitles.and.callFake(function () {
      return of(sagas);
    });

    await TestBed.configureTestingModule({
      imports: [BibSingle],
      //When BibSingle accesses these classes, spies are provided instead
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
        {
          provide: BibService,
          useValue: bibServiceSpy,
        },
        {
          provide: SagaService,
          useValue: sagaServiceSpy,
        },
        {
          provide: ActivatedRoute,
          useValue: activatedRouteMock,
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    //Removes bootstrap modal backdrop
    document.querySelectorAll(".modal-backdrop").forEach((el) => el.remove());
  });

  it("ngOnInit should return bibliography entries when not in add mode", () => {
    const fixture = TestBed.createComponent(BibSingle);
    fixture.detectChanges();

    const bibService = TestBed.inject(BibService) as jasmine.SpyObj<BibService>;

    expect(bibService.getBibEntryById).toHaveBeenCalledWith(bib.id!);
  });

  ["1.5", "", "1 ", "0", "abc", undefined].forEach((invalidParam) => {
    it(`Invalid parameter ${invalidParam} should not fetch saga`, () => {
      activatedRouteMock.snapshot.paramMap = convertToParamMap({ id: invalidParam });
      const fixture = TestBed.createComponent(BibSingle);

      const bibService = TestBed.inject(BibService) as jasmine.SpyObj<BibService>;

      fixture.detectChanges();

      expect(bibService.getBibEntryById).not.toHaveBeenCalled();
    });
  });

  it("Buttons are unavailable to unauthenticated users", () => {
    authServiceMock.$loggedIn.set(false);

    const fixture = TestBed.createComponent(BibSingle);
    fixture.detectChanges();

    const editButton = fixture.nativeElement.querySelector('[data-testid="edit-button"]');
    const deleteButton = fixture.nativeElement.querySelector('[data-testid="delete-button"]');

    expect(editButton).toBeNull();
    expect(deleteButton).toBeNull();
  });

  it("Buttons are available to all authenticated users", () => {
    const fixture = TestBed.createComponent(BibSingle);
    fixture.detectChanges();

    const editButton = fixture.nativeElement.querySelector('[data-testid="edit-button"]');
    const deleteButton = fixture.nativeElement.querySelector('[data-testid="delete-button"]');

    expect(editButton).not.toBeNull();
    expect(deleteButton).not.toBeNull();
  });

  it("Add modal posts bib entry", async () => {
    activatedRouteMock.snapshot.paramMap = convertToParamMap({ mode: "add" });
    const fixture = TestBed.createComponent(BibSingle);
    const bibService = TestBed.inject(BibService) as jasmine.SpyObj<BibService>;

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const typeField = fixture.nativeElement.querySelector('[data-testid="type-field"]');
    typeField.value = "Monograph";
    typeField.dispatchEvent(new Event("change", { bubbles: true }));

    fixture.detectChanges();

    const titleField = fixture.nativeElement.querySelector('[data-testid="title-field"]');
    titleField.value = "Title";
    titleField.dispatchEvent(new Event("input", { bubbles: true }));

    const authorsField = fixture.nativeElement.querySelector('[data-testid="authors-field"]');
    authorsField.value = "Author";
    authorsField.dispatchEvent(new Event("input", { bubbles: true }));

    const publisherField = fixture.nativeElement.querySelector('[data-testid="publisher-field"]');
    publisherField.value = "Publisher";
    publisherField.dispatchEvent(new Event("input", { bubbles: true }));

    const placeOfPublicationField = fixture.nativeElement.querySelector('[data-testid="place-of-publication-field"]');
    placeOfPublicationField.value = "Place";
    placeOfPublicationField.dispatchEvent(new Event("input", { bubbles: true }));

    const publicationYearField = fixture.nativeElement.querySelector('[data-testid="publication-year-field"]');
    publicationYearField.value = "2000";
    publicationYearField.dispatchEvent(new Event("input", { bubbles: true }));

    fixture.detectChanges();

    const saveButton = fixture.nativeElement.querySelector('[data-testid="save-button"]');
    saveButton.click();
    fixture.detectChanges();

    expect(bibService.postBib).toHaveBeenCalledTimes(1);
    expect(bibService.postBib).toHaveBeenCalledWith(
      jasmine.objectContaining({
        id: null,
        publicationType: PublicationType.MONOGRAPH,
        title: "Title",
        authors: "Author",
        publicationYear: "2000",
        publisher: "Publisher",
        placeOfPublication: "Place",
      }),
    );
  });

  it("Edit modal populates and updates bib entry", async () => {
    const fixture = TestBed.createComponent(BibSingle);
    const bibService = TestBed.inject(BibService) as jasmine.SpyObj<BibService>;
    //Runs ngOnInit
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    //Gets button by data-testid, clicks button, and triggers change detection which runs
    //this.type.valueChanges.pipe().
    const editButton = fixture.nativeElement.querySelector('[data-testid="edit-button"]');
    editButton.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const titleField = fixture.nativeElement.querySelector('[data-testid="title-field"]');
    titleField.value = "New title";
    titleField.dispatchEvent(new Event("input", { bubbles: true }));

    fixture.detectChanges();

    //Clicks the save button
    const saveButton = fixture.nativeElement.querySelector('[data-testid="save-button"]');
    saveButton.click();
    fixture.detectChanges();

    //Expects edit form to be valid, bib service to have updated entry and to have
    //returned the updated bib object
    expect(bibService.putBib).toHaveBeenCalledTimes(1);
    expect(bibService.putBib).toHaveBeenCalledWith(
      jasmine.objectContaining({
        publicationType: PublicationType.MONOGRAPH,
        id: 1,
        title: "New title",
      }),
    );
  });

  it("Delete modal deletes bib entry", async () => {
    const fixture = TestBed.createComponent(BibSingle);
    const bibService = TestBed.inject(BibService) as jasmine.SpyObj<BibService>;

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const deleteButton = fixture.nativeElement.querySelector('[data-testid="delete-button"]');
    const deleteConfirmButton = fixture.nativeElement.querySelector('[data-testid="delete-confirm-button"]');

    deleteButton.click();
    await fixture.whenStable();
    fixture.detectChanges();

    deleteConfirmButton.click();
    fixture.detectChanges();

    expect(bibService.deleteBib).toHaveBeenCalledTimes(1);
    expect(bibService.deleteBib).toHaveBeenCalledWith(1);
  });
});
