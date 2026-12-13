import { ComponentFixture, fakeAsync, flushMicrotasks, TestBed, tick } from "@angular/core/testing";

import { Characters } from "./characters";
import { signal } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { AuthService } from "../auth/auth.service";
import { CharactersService } from "./characters.service";
import { LocationsService } from "../locations/locations.service";
import { SagaService } from "../sagas/common/saga.service";
import { ISagaVersionTitleDto } from "../sagas/common/ISagaVersionTitleDto";
import { of } from "rxjs";
import { ILocationName } from "../locations/ILocationName";
import { ICharacter } from "./ICharacter";
import { Species } from "./Species";
import { Sex } from "./Sex";

//Important lessons learnt:
// - Add an async isAuthenticated to every test and await this in all tests which mutate data
// - 

describe("Characters", () => {
  let component: Characters;
  let fixture: ComponentFixture<Characters>;

  let activatedRouteMock: any;

  let authServiceMock = {
    $loggedIn: signal(true),
    isAuthenticated: async () => true,
  };

  let sagaVersion: ISagaVersionTitleDto = {
    id: 1,
    title: "Example saga title",
    abbreviation: "Abbreviation",
    sagaId: 1,
    published: true,
  };

  let sagaVersions: ISagaVersionTitleDto[] = [sagaVersion];

  let location: ILocationName = {
    id: 1,
    name: "Location",
    translation: "Translation",
  };

  let locations: ILocationName[] = [location];

  let character: ICharacter = {
    id: 1,
    name: "Name",
    species: Species.MISC_HUMANOID,
    sex: Sex.MALE,
    notes: "Notes",
    characterLocationDtos: [],
    sagaVersionIds: [],
  };

  let characters: ICharacter[] = [character];

  beforeEach(async () => {
    activatedRouteMock = {
      fragment: of("1"),
    };

    //Sets up the mock SagaService instance to be passed to the TestBed
    const sagaServiceSpy = jasmine.createSpyObj<SagaService>(["getSagaVersionTitles"]);
    //When the saga service's getSagaTitles function is called, return the list of sagas defined above
    sagaServiceSpy.getSagaVersionTitles.and.returnValue(of(sagaVersions));

    const locationsServiceSpy = jasmine.createSpyObj<LocationsService>(["getLocationNames"]);
    locationsServiceSpy.getLocationNames.and.returnValue(of(locations));

    //Sets up the mock BibService instance to be passed to the TestBed
    const charactersServiceSpy = jasmine.createSpyObj<CharactersService>([
      "getCharacters",
      "putCharacter",
      "postCharacter",
      "deleteCharacter",
    ]);
    //When the bib service's getBibEntryById function is called, return the bib entry defined above
    charactersServiceSpy.getCharacters.and.returnValue(of(characters));
    charactersServiceSpy.postCharacter.and.returnValue(of(character));
    charactersServiceSpy.putCharacter.and.returnValue(of(character));
    charactersServiceSpy.deleteCharacter.and.returnValue(of(null));

    await TestBed.configureTestingModule({
      imports: [Characters],
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
        {
          provide: CharactersService,
          useValue: charactersServiceSpy,
        },
        {
          provide: LocationsService,
          useValue: locationsServiceSpy,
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

  it("Should get characters, location names and saga version titles on init", async () => {
    fixture = TestBed.createComponent(Characters);
    component = fixture.componentInstance;

    const sagaService = TestBed.inject(SagaService) as jasmine.SpyObj<SagaService>;
    const locationsService = TestBed.inject(LocationsService) as jasmine.SpyObj<LocationsService>;
    const charactersService = TestBed.inject(CharactersService) as jasmine.SpyObj<CharactersService>;

    fixture.detectChanges();
    await fixture.whenStable();

    expect(sagaService.getSagaVersionTitles).toHaveBeenCalledTimes(1);
    expect(locationsService.getLocationNames).toHaveBeenCalledTimes(1);
    expect(charactersService.getCharacters).toHaveBeenCalledTimes(1);
  });

  it("Should scroll to entry if fragment is not null", fakeAsync(() => {
    fixture = TestBed.createComponent(Characters);
    fixture.detectChanges();
    
    flushMicrotasks();
    fixture.detectChanges();

    var character: HTMLElement = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeTruthy();

    tick(100);
    expect(character.classList.contains("highlight-row")).toBeTrue();
  }));

  it("Can clear species filter", async () => {
    fixture = TestBed.createComponent(Characters);
    fixture.detectChanges();

    await fixture.whenStable();
    fixture.detectChanges();

    var character = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeTruthy();

    //Apply filter
    const speciesCheckbox = fixture.nativeElement.querySelector('[data-testid="species-checkbox-2"]');
    speciesCheckbox.click();
    fixture.detectChanges();

    //Sex UNKNOWN not present in character; character is expected to be filtered out
    character = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeNull();

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-species-filter-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    //Filter is cleared; saga shoudl return
    character = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeTruthy();
  });

  it("Can clear sex filter", async () => {
    fixture = TestBed.createComponent(Characters);
    fixture.detectChanges();

    await fixture.whenStable();
    fixture.detectChanges();

    var character = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeTruthy();

    //Apply filter
    const sexCheckbox = fixture.nativeElement.querySelector('[data-testid="sex-checkbox-2"]');
    sexCheckbox.click();
    fixture.detectChanges();

    //Sex UNKNOWN not present in character; character is expected to be filtered out
    character = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeNull();

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-sex-filter-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    //Filter is cleared; saga shoudl return
    character = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeTruthy();
  });

  it("Can clear saga version filter", async () => {
    fixture = TestBed.createComponent(Characters);
    fixture.detectChanges();

    await fixture.whenStable();
    fixture.detectChanges();

    var character = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeTruthy();

    //Apply filter
    const sagaCheckbox = fixture.nativeElement.querySelector('[data-testid="saga-checkbox-0"]');
    sagaCheckbox.click();
    fixture.detectChanges();

    //Saga ID not present in character; character is expected to be filtered out
    character = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeNull();

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-saga-version-filter-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    //Filter is cleared; saga shoudl return
    character = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeTruthy();
  });

  it("Can clear all filters", async () => {
    fixture = TestBed.createComponent(Characters);
    fixture.detectChanges();

    await fixture.whenStable();
    fixture.detectChanges();

    var character = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeTruthy();

    //Apply filters
    const speciesCheckbox = fixture.nativeElement.querySelector('[data-testid="species-checkbox-0"]');
    speciesCheckbox.click();

    const sexCheckbox = fixture.nativeElement.querySelector('[data-testid="sex-checkbox-0"]');
    sexCheckbox.click();

    const sagaCheckbox = fixture.nativeElement.querySelector('[data-testid="saga-checkbox-0"]');
    sagaCheckbox.click();
    fixture.detectChanges();

    //Saga ID not present in saga; saga is expected to be filtered out
    character = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeNull();

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-all-filters-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    //Filter is cleared; saga shoudl return
    character = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeTruthy();
  });

  it("Post character should call service and return data", async () => {
    fixture = TestBed.createComponent(Characters);
    component = fixture.componentInstance;

    const charactersService = TestBed.inject(CharactersService) as jasmine.SpyObj<CharactersService>;

    fixture.detectChanges();
    await fixture.whenStable();

    const addButton = fixture.nativeElement.querySelector('[data-testid="add-button"]');
    addButton.click();

    //The add button checks asynchronously whether the user is logged in, so
    //it's necessary to wait here
    await fixture.whenStable();
    fixture.detectChanges();

    const nameField = fixture.nativeElement.querySelector('[data-testid="name-field"]');
    nameField.value = "Name";
    nameField.dispatchEvent(new Event("input", { bubbles: true }));

    const speciesField = fixture.nativeElement.querySelector('[data-testid="species-field"]');
    speciesField.value = "Human";
    speciesField.dispatchEvent(new Event("change", { bubbles: true }));

    const sexField = fixture.nativeElement.querySelector('[data-testid="sex-field"]');
    sexField.value = "Male";
    sexField.dispatchEvent(new Event("change", { bubbles: true }));

    const notesField = fixture.nativeElement.querySelector('[data-testid="notes-field"]');
    notesField.value = "Notes";
    notesField.dispatchEvent(new Event("input", { bubbles: true }));

    fixture.detectChanges();

    const saveButton = fixture.nativeElement.querySelector('[data-testid="save-button"]');
    saveButton.click();
    fixture.detectChanges();

    expect(charactersService.postCharacter).toHaveBeenCalledTimes(1);
    expect(charactersService.postCharacter).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({
        id: null,
        name: "Name",
        species: Species.HUMAN,
        sex: Sex.MALE,
        notes: "Notes",
      }),
    );
  });

  it("Put character should call service and return data", async () => {
    fixture = TestBed.createComponent(Characters);
    component = fixture.componentInstance;

    const charactersService = TestBed.inject(CharactersService) as jasmine.SpyObj<CharactersService>;

    fixture.detectChanges();
    await fixture.whenStable();
    //Second detect changes to update 'initialising' boolean and display table
    fixture.detectChanges();

    const editButton = fixture.nativeElement.querySelector('[data-testid="edit-button"]');
    editButton.click();
    fixture.detectChanges();

    //The edit button checks asynchronously whether the user is logged in, so
    //it's necessary to wait here
    await fixture.whenStable();
    fixture.detectChanges();

    const nameField = fixture.nativeElement.querySelector('[data-testid="name-field"]');
    nameField.value = "Updated name";
    nameField.dispatchEvent(new Event("input", { bubbles: true }));

    const speciesField = fixture.nativeElement.querySelector('[data-testid="species-field"]');
    speciesField.value = "Troll";
    speciesField.dispatchEvent(new Event("change", { bubbles: true }));

    const sexField = fixture.nativeElement.querySelector('[data-testid="sex-field"]');
    sexField.value = "Female";
    sexField.dispatchEvent(new Event("change", { bubbles: true }));

    const notesField = fixture.nativeElement.querySelector('[data-testid="notes-field"]');
    notesField.value = "Edited notes";
    notesField.dispatchEvent(new Event("input", { bubbles: true }));

    const saveButton = fixture.nativeElement.querySelector('[data-testid="save-button"]');
    saveButton.click();
    fixture.detectChanges();

    expect(charactersService.putCharacter).toHaveBeenCalledTimes(1);
    expect(charactersService.putCharacter).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({
        id: 1,
        name: "Updated name",
        species: Species.TROLL,
        sex: Sex.FEMALE,
        notes: "Edited notes",
      }),
    );
  });

  it("Delete character should call service", async () => {
    fixture = TestBed.createComponent(Characters);
    component = fixture.componentInstance;

    const charactersService = TestBed.inject(CharactersService) as jasmine.SpyObj<CharactersService>;

    fixture.detectChanges();
    await fixture.whenStable();
    //Second detect changes to update 'initialising' boolean and display table
    fixture.detectChanges();

    const deleteButton = fixture.nativeElement.querySelector('[data-testid="delete-button"]');
    deleteButton.click();
    fixture.detectChanges();

    //The delete button checks asynchronously whether the user is logged in, so
    //it's necessary to wait here
    await fixture.whenStable();
    fixture.detectChanges();

    const deleteConfirmButton = fixture.nativeElement.querySelector('[data-testid="delete-confirm-button"]');
    deleteConfirmButton.click();
    fixture.detectChanges();

    expect(charactersService.deleteCharacter).toHaveBeenCalledTimes(1);
  });
});
