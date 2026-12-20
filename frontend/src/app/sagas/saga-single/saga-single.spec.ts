import { TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap, ParamMap } from "@angular/router";
import { SagaSingle } from "./saga-single";
import { ISagaResponseDto } from "../common/ISagaResponseDto";
import { ISagaTitleDto } from "../common/ISagaTitleDto";
import { of } from "rxjs";
import { SagaService } from "../common/saga.service";
import { signal } from "@angular/core";
import { AuthService } from "../../auth/auth.service";
import { SagaDate } from "../common/SagaDate";
import { ISagaVersionResponseDto } from "../common/ISagaVersionResponseDto";

describe("SagaSingle", () => {
  let activatedRouteMock: any;

  let authServiceMock = {
    $loggedIn: signal(true),
    $isAdmin: signal(true),
    isAuthenticated: async () => true,
  };

    let sagaVersionResponseDto: ISagaVersionResponseDto = {
    id: 1,
    title: "Saga version title",
    abbreviation: "Saga version",
    description: "",
    date: SagaDate._1200_1250,
    sagaId: 1,
    sagaMotifs: [],
    characterNames: [],
    locationNames: []
  }

  let sagaResponseDto: ISagaResponseDto = {
    id: 1,
    title: "Title",
    translatedTitle: "Translated title",
    pageAuthor: "Author",
    description: "Description",
    translated: false,
    published: false,
    bibDtos: [],
    sagaVersions: [sagaVersionResponseDto],
    sagaMsDtos: [],
  };

  let sagaTitleDto: ISagaTitleDto = {
    id: 1,
    title: "Example saga title",
    translatedTitle: "Translated title",
    earliestMsDate: SagaDate._1200_1250,
    published: true,
  };

  let sagaTitleDtos: ISagaTitleDto[] = [sagaTitleDto];

  //Executed before each it() test
  beforeEach(async () => {
    //Sets up the activated route to be provided to the TestBed
    activatedRouteMock = {
      snapshot: {
        paramMap: convertToParamMap({}),
      },
    };

    //Initialisation
    authServiceMock.$isAdmin.set(true);
    authServiceMock.$loggedIn.set(true);

    activatedRouteMock.snapshot.paramMap = convertToParamMap({ id: "1" });

    //Sets up the mock SagaService instance to be passed to the TestBed
    const sagaServiceSpy = jasmine.createSpyObj<SagaService>([
      "getSagaById",
      "getSagaTitles",
      "putSaga",
      "postSaga",
      "deleteSaga",
    ]);

    sagaServiceSpy.getSagaById.and.returnValue(of(sagaResponseDto));
    sagaServiceSpy.getSagaTitles.and.returnValue(of(sagaTitleDtos));
    sagaServiceSpy.postSaga.and.returnValue(of(sagaResponseDto));
    sagaServiceSpy.putSaga.and.returnValue(of(sagaResponseDto));
    sagaServiceSpy.deleteSaga.and.returnValue(of(null));

    await TestBed.configureTestingModule({
      imports: [SagaSingle],
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock,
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

  //Tests
  it("Component should be created", () => {
    //Creates testing harness
    const fixture = TestBed.createComponent(SagaSingle);
    //Instance of the component class
    const component = fixture.componentInstance;
    //Triggers change detection cycle, including running ngOnInit if not run before
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it("ngOnInit should return sagas when not in add mode", () => {
    const fixture = TestBed.createComponent(SagaSingle);
    const sagaService = TestBed.inject(SagaService) as jasmine.SpyObj<SagaService>;
    fixture.detectChanges();

    expect(sagaService.getSagaById).toHaveBeenCalledWith(1);
  });

  ["1.5", "", "1 ", "0", "abc", undefined].forEach((invalidParam) => {
    it(`Invalid parameter ${invalidParam} should not fetch saga`, () => {
      activatedRouteMock.snapshot.paramMap = convertToParamMap({ id: invalidParam });
      const fixture = TestBed.createComponent(SagaSingle);

      const sagaService = TestBed.inject(SagaService) as jasmine.SpyObj<SagaService>;

      fixture.detectChanges();

      expect(sagaService.getSagaById).not.toHaveBeenCalled();
    });
  });

  it("Buttons are unavailable to unauthenticated users", async () => {
    authServiceMock.$isAdmin.set(false);
    authServiceMock.$loggedIn.set(false);

    const fixture = TestBed.createComponent(SagaSingle);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const editButton = fixture.nativeElement.querySelector('[data-testid="edit-button"]');
    const deleteButton = fixture.nativeElement.querySelector('[data-testid="delete-button"]');

    expect(editButton).toBeNull();
    expect(deleteButton).toBeNull();
  });

  it("Delete button not available to regular users", async() => {
    authServiceMock.$isAdmin.set(false);

    const fixture = TestBed.createComponent(SagaSingle);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const editButton = fixture.nativeElement.querySelector('[data-testid="edit-button"]');
    const deleteButton = fixture.nativeElement.querySelector('[data-testid="delete-button"]');

    expect(editButton).not.toBeNull();
    expect(deleteButton).toBeNull();
  });

  it("All buttons available to admin", async () => {
    const fixture = TestBed.createComponent(SagaSingle);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const editButton = fixture.nativeElement.querySelector('[data-testid="edit-button"]');
    const deleteButton = fixture.nativeElement.querySelector('[data-testid="delete-button"]');

    expect(editButton).not.toBeNull();
    expect(deleteButton).not.toBeNull();
  });

  it("Add modal posts saga", async () => {
    activatedRouteMock.snapshot.paramMap = convertToParamMap({ mode: "add" });
    const fixture = TestBed.createComponent(SagaSingle);

    fixture.detectChanges();
    await fixture.whenStable();

    const addSagaVersionButton = fixture.nativeElement.querySelector('[data-testid="add-saga-version-button"]');
    addSagaVersionButton.click();
    fixture.detectChanges();

    const titleField = fixture.nativeElement.querySelector('[data-testid="title-field"]');
    titleField.value = "Saga title";
    titleField.dispatchEvent(new Event("input", { bubbles: true }));

    const translatedTitleField = fixture.nativeElement.querySelector('[data-testid="translated-title-field"]');
    translatedTitleField.value = "Translated saga title";
    translatedTitleField.dispatchEvent(new Event("input", { bubbles: true }));

    const pageAuthorField = fixture.nativeElement.querySelector('[data-testid="page-author-field"]');
    pageAuthorField.value = "Author";
    pageAuthorField.dispatchEvent(new Event("input", { bubbles: true }));

    for (let i of [0, 1]) {
      const sagaVersionTitle = fixture.nativeElement.querySelector(`[data-testid="saga-version-title-${i}"]`);
      sagaVersionTitle.value = `Saga version title ${i}`;
      sagaVersionTitle.dispatchEvent(new Event("input", { bubbles: true }));

      const sagaVersionDate = fixture.nativeElement.querySelector(`[data-testid="saga-version-date-${i}"]`);
      sagaVersionDate.value = `1250-1300`;
      sagaVersionDate.dispatchEvent(new Event("change", { bubbles: true }));

      const sagaVersionAbbreviation = fixture.nativeElement.querySelector(
        `[data-testid="saga-version-abbreviation-${i}"]`,
      );
      sagaVersionAbbreviation.value = `Saga ${i}`;
      sagaVersionAbbreviation.dispatchEvent(new Event("input", { bubbles: true }));
    }

    const saveButton = fixture.nativeElement.querySelector('[data-testid="save-button"]');
    const sagaService = TestBed.inject(SagaService) as jasmine.SpyObj<SagaService>;
    saveButton.click();
    fixture.detectChanges();

    expect(sagaService.postSaga).toHaveBeenCalledTimes(1);
    expect(sagaService.postSaga).toHaveBeenCalledWith(
      jasmine.objectContaining({
        id: null,
        title: "Saga title",
        translatedTitle: "Translated saga title",
      }),
    );
  });

  it("Edit modal populates and updates saga", async () => {
    activatedRouteMock.snapshot.paramMap = convertToParamMap({ id: "1" });
    const fixture = TestBed.createComponent(SagaSingle);
    const sagaService = TestBed.inject(SagaService) as jasmine.SpyObj<SagaService>;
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
    titleField.value = "Updated title";
    titleField.dispatchEvent(new Event("input", { bubbles: true }));

    //Clicks the save button
    const saveButton = fixture.nativeElement.querySelector('[data-testid="save-button"]');
    saveButton.click();
    fixture.detectChanges();

    //Expects edit form to be valid, bib service to have updated entry and to have
    //returned the updated bib object
    expect(sagaService.putSaga).toHaveBeenCalledTimes(1);
    expect(sagaService.putSaga).toHaveBeenCalledWith(
      jasmine.objectContaining({
        id: 1,
        title: "Updated title",
      }),
    );
  });

  it("Delete modal deletes saga", async () => {
    activatedRouteMock.snapshot.paramMap = convertToParamMap({ id: "1" });
    const fixture = TestBed.createComponent(SagaSingle);
    const sagaService = TestBed.inject(SagaService) as jasmine.SpyObj<SagaService>;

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

    expect(sagaService.deleteSaga).toHaveBeenCalledTimes(1);
    expect(sagaService.deleteSaga).toHaveBeenCalledWith(1);
  });
});
