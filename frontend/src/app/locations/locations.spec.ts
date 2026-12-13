import { ComponentFixture, fakeAsync, flushMicrotasks, TestBed, tick } from "@angular/core/testing";

import { signal } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { AuthService } from "../auth/auth.service";
import { LocationsService } from "../locations/locations.service";
import { SagaService } from "../sagas/common/saga.service";
import { ISagaVersionTitleDto } from "../sagas/common/ISagaVersionTitleDto";
import { of } from "rxjs";
import { Locations } from "./locations";
import { ICharacter } from "../characters/ICharacter";
import { Species } from "../characters/Species";
import { Sex } from "../characters/Sex";
import { CharactersService } from "../characters/characters.service";
import { ICharacterName } from "../characters/ICharacterName";
import { ILocation } from "./ILocation";
import { Continent } from "./Continent";

describe("Locations", () => {
  let component: Locations;
  let fixture: ComponentFixture<Locations>;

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

  let character: ICharacterName = {
    id: 1,
    name: "Character name",
  };

  let characters: ICharacterName[] = [character];

  let location: ILocation = {
    id: 1,
    name: "Location name",
    translation: "Translation",
    continent: Continent.EUROPE,
    notes: "Notes",
    locationCharacterDtos: [],
    sagaVersionIds: [],
  };

  let locations: ILocation[] = [location];

  beforeEach(async () => {
    activatedRouteMock = {
      fragment: of("1"),
    };

    //Sets up the mock SagaService instance to be passed to the TestBed
    const sagaServiceSpy = jasmine.createSpyObj<SagaService>(["getSagaVersionTitles"]);
    //When the saga service's getSagaTitles function is called, return the list of sagas defined above
    sagaServiceSpy.getSagaVersionTitles.and.returnValue(of(sagaVersions));

    const charactersServiceSpy = jasmine.createSpyObj<CharactersService>(["getCharacterNames"]);
    charactersServiceSpy.getCharacterNames.and.returnValue(of(characters));

    //Sets up the mock BibService instance to be passed to the TestBed
    const locationsServiceSpy = jasmine.createSpyObj<LocationsService>([
      "getLocations",
      "putLocation",
      "postLocation",
      "deleteLocation",
    ]);
    //When the bib service's getBibEntryById function is called, return the bib entry defined above
    locationsServiceSpy.getLocations.and.returnValue(of(locations));
    locationsServiceSpy.postLocation.and.returnValue(of(location));
    locationsServiceSpy.putLocation.and.returnValue(of(location));
    locationsServiceSpy.deleteLocation.and.returnValue(of(null));

    await TestBed.configureTestingModule({
      imports: [Locations],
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
    fixture = TestBed.createComponent(Locations);
    component = fixture.componentInstance;

    const sagaService = TestBed.inject(SagaService) as jasmine.SpyObj<SagaService>;
    const locationsService = TestBed.inject(LocationsService) as jasmine.SpyObj<LocationsService>;
    const charactersService = TestBed.inject(CharactersService) as jasmine.SpyObj<CharactersService>;

    fixture.detectChanges();
    await fixture.whenStable();

    expect(sagaService.getSagaVersionTitles).toHaveBeenCalledTimes(1);
    expect(locationsService.getLocations).toHaveBeenCalledTimes(1);
    expect(charactersService.getCharacterNames).toHaveBeenCalledTimes(1);
  });

  it("Should scroll to entry if fragment is not null", fakeAsync(() => {
    fixture = TestBed.createComponent(Locations);
    fixture.detectChanges();

    flushMicrotasks();
    fixture.detectChanges();

    var location: HTMLElement = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(location).toBeTruthy();

    tick(100);
    expect(location.classList.contains("highlight-row")).toBeTrue();
  }));

  it("Can clear continent filter", async () => {
    fixture = TestBed.createComponent(Locations);
    fixture.detectChanges();

    await fixture.whenStable();
    fixture.detectChanges();

    var location = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(character).toBeTruthy();

    //Apply filter
    const continentCheckbox = fixture.nativeElement.querySelector('[data-testid="continent-checkbox-2"]');
    continentCheckbox.click();
    fixture.detectChanges();

    location = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(location).toBeNull();

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-continent-filter-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    //Filter is cleared; saga shoudl return
    location = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(location).toBeTruthy();
  });

  it("Can clear saga version filter", async () => {
    fixture = TestBed.createComponent(Locations);
    fixture.detectChanges();

    await fixture.whenStable();
    fixture.detectChanges();

    var location = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(location).toBeTruthy();

    //Apply filter
    const sagaVersionCheckbox = fixture.nativeElement.querySelector('[data-testid="saga-version-checkbox-0"]');
    sagaVersionCheckbox.click();
    fixture.detectChanges();

    //Sex UNKNOWN not present in character; character is expected to be filtered out
    location = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(location).toBeNull();

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-saga-version-filter-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    //Filter is cleared; saga shoudl return
    location = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(location).toBeTruthy();
  });

  it("Can clear all filters", async () => {
    fixture = TestBed.createComponent(Locations);
    fixture.detectChanges();

    await fixture.whenStable();
    fixture.detectChanges();

    var location = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(location).toBeTruthy();

    //Apply continents filter
    const continentCheckbox = fixture.nativeElement.querySelector('[data-testid="continent-checkbox-2"]');
    continentCheckbox.click();
    fixture.detectChanges();

    //Apply saga filter
    const sagaCheckbox = fixture.nativeElement.querySelector('[data-testid="saga-version-checkbox-0"]');
    sagaCheckbox.click();
    fixture.detectChanges();

    //Sex UNKNOWN not present in character; character is expected to be filtered out
    location = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(location).toBeNull();

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-all-filters-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    //Filter is cleared; saga shoudl return
    location = fixture.nativeElement.querySelector('[data-testid="entry-1"]');
    expect(location).toBeTruthy();
  });

  it("Post location should call service and return data", async () => {
    fixture = TestBed.createComponent(Locations);
    component = fixture.componentInstance;

    const locationsService = TestBed.inject(LocationsService) as jasmine.SpyObj<LocationsService>;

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

    const translationField = fixture.nativeElement.querySelector('[data-testid="translation-field"]');
    translationField.value = "Translation";
    translationField.dispatchEvent(new Event("input", { bubbles: true }));

    const continentField = fixture.nativeElement.querySelector('[data-testid="continent-field"]');
    continentField.value = "Asia";
    continentField.dispatchEvent(new Event("change", { bubbles: true }));

    const notesField = fixture.nativeElement.querySelector('[data-testid="notes-field"]');
    notesField.value = "Notes";
    notesField.dispatchEvent(new Event("input", { bubbles: true }));

    fixture.detectChanges();

    const saveButton = fixture.nativeElement.querySelector('[data-testid="save-button"]');
    saveButton.click();
    fixture.detectChanges();

    expect(locationsService.postLocation).toHaveBeenCalledTimes(1);
    expect(locationsService.postLocation).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({
        id: null,
        name: "Name",
        translation: "Translation",
        continent: Continent.ASIA,
        notes: "Notes",
      }),
    );
  });

  it("Put location should call service and return data", async () => {
    fixture = TestBed.createComponent(Locations);
    component = fixture.componentInstance;

    const locationsService = TestBed.inject(LocationsService) as jasmine.SpyObj<LocationsService>;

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
    nameField.value = "New name";
    nameField.dispatchEvent(new Event("input", { bubbles: true }));

    const translationField = fixture.nativeElement.querySelector('[data-testid="translation-field"]');
    translationField.value = "New translation";
    translationField.dispatchEvent(new Event("input", { bubbles: true }));

    const continentField = fixture.nativeElement.querySelector('[data-testid="continent-field"]');
    continentField.value = "Africa";
    continentField.dispatchEvent(new Event("change", { bubbles: true }));

    const notesField = fixture.nativeElement.querySelector('[data-testid="notes-field"]');
    notesField.value = "New notes";
    notesField.dispatchEvent(new Event("input", { bubbles: true }));

    const saveButton = fixture.nativeElement.querySelector('[data-testid="save-button"]');
    saveButton.click();
    fixture.detectChanges();

    expect(locationsService.putLocation).toHaveBeenCalledTimes(1);
    expect(locationsService.putLocation).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({
        id: 1,
        name: "New name",
        translation: "New translation",
        continent: Continent.AFRICA,
        notes: "New notes",
      }),
    );
  });

  it("Delete location should call service", async () => {
    fixture = TestBed.createComponent(Locations);
    component = fixture.componentInstance;

    const locationsService = TestBed.inject(LocationsService) as jasmine.SpyObj<LocationsService>;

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

    expect(locationsService.deleteLocation).toHaveBeenCalledTimes(1);
  });
});
