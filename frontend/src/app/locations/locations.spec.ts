import { ComponentFixture, TestBed } from "@angular/core/testing";

import { signal } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { AuthService } from "../auth/auth.service";
import { LocationsService } from "../locations/locations.service";
import { SagaService } from "../sagas/common/saga.service";
import { ISagaVersionTitleDto } from "../sagas/common/ISagaVersionTitleDto";
import { of } from "rxjs";
import { ILocationName } from "../locations/ILocationName";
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
    sagaVersionIds: []
  }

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

  it("Should get characters, location names and saga version titles on init", async () => {
    fixture = TestBed.createComponent(Locations);
    component = fixture.componentInstance;

    const sagaService = TestBed.inject(SagaService) as jasmine.SpyObj<SagaService>;
    const locationsService = TestBed.inject(LocationsService) as jasmine.SpyObj<LocationsService>;
    const charactersService = TestBed.inject(CharactersService) as jasmine.SpyObj<CharactersService>;

    spyOn(component, "getLocations").and.callThrough();
    spyOn(component, "getCharacterNames").and.callThrough();
    spyOn(component, "getSagaVersionTitles").and.callThrough();

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.getCharacterNames).toHaveBeenCalledTimes(1);
    expect(component.getLocations).toHaveBeenCalledTimes(1);
    expect(component.getSagaVersionTitles).toHaveBeenCalledTimes(1);

    expect(sagaService.getSagaVersionTitles).toHaveBeenCalledTimes(1);
    expect(locationsService.getLocations).toHaveBeenCalledTimes(1);
    expect(charactersService.getCharacterNames).toHaveBeenCalledTimes(1);
  });

  it("Should scroll to entry if fragment is not null", async () => {
    fixture = TestBed.createComponent(Locations);
    component = fixture.componentInstance;
    spyOn(component, "scrollToLocation");

    fixture.detectChanges();
    await fixture.whenStable();
    console.log(component.fragment);
    expect(component.scrollToLocation).toHaveBeenCalledTimes(1);
  });

  it("Can clear continent filter", () => {
    fixture = TestBed.createComponent(Locations);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.$filters.update((current) => ({
      ...current,
      continentsFilter: ["Continent"],
    }));

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-continent-filter-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    expect(component.$filters().continentsFilter).toHaveSize(0);
  });


  it("Can clear saga version filter", () => {
    fixture = TestBed.createComponent(Locations);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.$filters.update((current) => ({
      ...current,
      sagaVersionFilter: [1],
    }));

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-saga-version-filter-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    expect(component.$filters().sagaVersionFilter).toHaveSize(0);
  });

  it("Can clear all filters", () => {
    fixture = TestBed.createComponent(Locations);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.$searchForm.searchTerm().value.set("Term");

    component.$filters.update(() => ({
      continentsFilter: ["Continent"],
      sagaVersionFilter: [1],
    }));

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-all-filters-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    expect(component.$filters().continentsFilter).toHaveSize(0);
    expect(component.$filters().sagaVersionFilter).toHaveSize(0);
    expect(component.$searchForm.searchTerm().value()).toBeFalsy();
  });

  it("Post location should call service and return data", async () => {
    fixture = TestBed.createComponent(Locations);
    component = fixture.componentInstance;

    const locationsService = TestBed.inject(LocationsService) as jasmine.SpyObj<LocationsService>;

    spyOn(component, "submitAddOrEdit").and.callThrough();
    spyOn(component, "postLocation").and.callThrough();
    spyOn(component, "openAddEditModal");
    spyOn(component, "closeAddEditModal");

    fixture.detectChanges();
    await fixture.whenStable();

    const addButton = fixture.nativeElement.querySelector('[data-testid="add-button"]');
    addButton.click();
    fixture.detectChanges();

    component.id.setValue(null);
    component.name.setValue("Name");
    component.translation.setValue("Translation");
    component.continent.setValue("Asia");
    component.notes.setValue("Notes");

    const saveButton = fixture.nativeElement.querySelector('[data-testid="save-button"]');
    saveButton.click();
    fixture.detectChanges();

    expect(component.editForm.valid).toBeTrue();
    expect(component.submitAddOrEdit).toHaveBeenCalledTimes(1);
    expect(component.postLocation).toHaveBeenCalledTimes(1);
    expect(component.openAddEditModal).toHaveBeenCalledTimes(1);
    expect(component.closeAddEditModal).toHaveBeenCalledTimes(1);

    expect(locationsService.postLocation).toHaveBeenCalledTimes(1);
    expect(locationsService.postLocation).toHaveBeenCalledOnceWith(jasmine.objectContaining({
      id: null,
      name: "Name",
      translation: "Translation",
      continent: Continent.ASIA,
      notes: "Notes"
    }));
  });

  it("Put location should call service and return data", async () => {
    fixture = TestBed.createComponent(Locations);
    component = fixture.componentInstance;

    const locationsService = TestBed.inject(LocationsService) as jasmine.SpyObj<LocationsService>;

    spyOn(component, "submitAddOrEdit").and.callThrough();
    spyOn(component, "updateLocation").and.callThrough();
    spyOn(component, "openAddEditModal");
    spyOn(component, "closeAddEditModal");

    fixture.detectChanges();
    await fixture.whenStable();
    //Second detect changes to update 'initialising' boolean and display table
    fixture.detectChanges();

    const editButton = fixture.nativeElement.querySelector('[data-testid="edit-button"]');
    editButton.click();
    fixture.detectChanges();

    component.id.setValue(1);
    component.name.setValue("Updated name");
    component.translation.setValue("Updated translation");
    component.continent.setValue("Africa");
    component.notes.setValue("Edited notes");

    const saveButton = fixture.nativeElement.querySelector('[data-testid="save-button"]');
    saveButton.click();
    fixture.detectChanges();

    expect(component.editForm.valid).toBeTrue();
    expect(component.submitAddOrEdit).toHaveBeenCalledTimes(1);
    expect(component.updateLocation).toHaveBeenCalledTimes(1);
    expect(component.openAddEditModal).toHaveBeenCalledTimes(1);
    expect(component.closeAddEditModal).toHaveBeenCalledTimes(1);

    expect(locationsService.putLocation).toHaveBeenCalledTimes(1);
    expect(locationsService.putLocation).toHaveBeenCalledOnceWith(jasmine.objectContaining({
      id: 1,
      name: "Updated name",
      translation: "Updated translation",
      continent: Continent.AFRICA,
      notes: "Edited notes"
    }));
  });

  it("Delete location should call service", async () => {
    fixture = TestBed.createComponent(Locations);
    component = fixture.componentInstance;

    const locationsService = TestBed.inject(LocationsService) as jasmine.SpyObj<LocationsService>;

    spyOn(component, "deleteLocation").and.callThrough();
    spyOn(component, "openDeleteModal");
    spyOn(component, "closeDeleteModal");

    fixture.detectChanges();
    await fixture.whenStable();
    //Second detect changes to update 'initialising' boolean and display table
    fixture.detectChanges();

    const deleteButton = fixture.nativeElement.querySelector('[data-testid="delete-button"]');
    deleteButton.click();
    fixture.detectChanges();

    const deleteConfirmButton = fixture.nativeElement.querySelector('[data-testid="delete-confirm-button"]');
    deleteConfirmButton.click();
    fixture.detectChanges();

    expect(component.deleteLocation).toHaveBeenCalledTimes(1);
    expect(component.openDeleteModal).toHaveBeenCalledTimes(1);
    expect(component.openDeleteModal).toHaveBeenCalledWith(1);
    expect(component.closeDeleteModal).toHaveBeenCalledTimes(1);

    expect(locationsService.deleteLocation).toHaveBeenCalledTimes(1);
  });
});
