import { ComponentFixture, TestBed } from "@angular/core/testing";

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

describe("Characters", () => {
  let component: Characters;
  let fixture: ComponentFixture<Characters>;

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

  it("Should get characters, location names and saga version titles on init", async () => {
    fixture = TestBed.createComponent(Characters);
    component = fixture.componentInstance;

    const sagaService = TestBed.inject(SagaService) as jasmine.SpyObj<SagaService>;
    const locationsService = TestBed.inject(LocationsService) as jasmine.SpyObj<LocationsService>;
    const charactersService = TestBed.inject(CharactersService) as jasmine.SpyObj<CharactersService>;

    spyOn(component, "getCharacters").and.callThrough();
    spyOn(component, "getLocationNames").and.callThrough();
    spyOn(component, "getSagaVersionTitles").and.callThrough();

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.getCharacters).toHaveBeenCalledTimes(1);
    expect(component.getLocationNames).toHaveBeenCalledTimes(1);
    expect(component.getSagaVersionTitles).toHaveBeenCalledTimes(1);

    expect(sagaService.getSagaVersionTitles).toHaveBeenCalledTimes(1);
    expect(locationsService.getLocationNames).toHaveBeenCalledTimes(1);
    expect(charactersService.getCharacters).toHaveBeenCalledTimes(1);
  });

  it("Should scroll to entry if fragment is not null", async () => {
    fixture = TestBed.createComponent(Characters);
    component = fixture.componentInstance;
    spyOn(component, "scrollToCharacter");

    fixture.detectChanges();
    await fixture.whenStable();
    console.log(component.fragment);
    expect(component.scrollToCharacter).toHaveBeenCalledTimes(1);
  });

  it("Can clear species filter", () => {
    fixture = TestBed.createComponent(Characters);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.$filters.update((current) => ({
      ...current,
      speciesFilter: ["Species"],
    }));

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-species-filter-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    expect(component.$filters().speciesFilter).toHaveSize(0);
  });

  it("Can clear sex filter", () => {
    fixture = TestBed.createComponent(Characters);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.$filters.update((current) => ({
      ...current,
      sexFilter: ["Sex"],
    }));

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-sex-filter-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    expect(component.$filters().sexFilter).toHaveSize(0);
  });

  it("Can clear saga version filter", () => {
    fixture = TestBed.createComponent(Characters);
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
    fixture = TestBed.createComponent(Characters);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.$searchForm.searchTerm().value.set("Term");

    component.$filters.update(() => ({
      speciesFilter: ["Species"],
      sexFilter: ["Sex"],
      sagaVersionFilter: [1],
    }));

    const clearFilterButton = fixture.nativeElement.querySelector('[data-testid="clear-all-filters-button"]');
    clearFilterButton.click();
    fixture.detectChanges();

    expect(component.$filters().speciesFilter).toHaveSize(0);
    expect(component.$filters().sexFilter).toHaveSize(0);
    expect(component.$filters().sagaVersionFilter).toHaveSize(0);
    expect(component.$searchForm.searchTerm().value()).toBeFalsy();
  });

  it("Post character should call service and return data", async () => {
    fixture = TestBed.createComponent(Characters);
    component = fixture.componentInstance;

    const charactersService = TestBed.inject(CharactersService) as jasmine.SpyObj<CharactersService>;

    spyOn(component, "submitAddOrEdit").and.callThrough();
    spyOn(component, "postCharacter").and.callThrough();
    spyOn(component, "openAddEditModal");
    spyOn(component, "closeAddEditModal");

    fixture.detectChanges();
    await fixture.whenStable();

    const addButton = fixture.nativeElement.querySelector('[data-testid="add-button"]');
    addButton.click();
    fixture.detectChanges();

    component.id.setValue(null);
    component.name.setValue("Name");
    component.species.setValue("Human");
    component.sex.setValue("Male");
    component.notes.setValue("Notes");

    const saveButton = fixture.nativeElement.querySelector('[data-testid="save-button"]');
    saveButton.click();
    fixture.detectChanges();

    expect(component.editForm.valid).toBeTrue();
    expect(component.submitAddOrEdit).toHaveBeenCalledTimes(1);
    expect(component.postCharacter).toHaveBeenCalledTimes(1);
    expect(component.openAddEditModal).toHaveBeenCalledTimes(1);
    expect(component.closeAddEditModal).toHaveBeenCalledTimes(1);

    expect(charactersService.postCharacter).toHaveBeenCalledTimes(1);
    expect(charactersService.postCharacter).toHaveBeenCalledOnceWith(jasmine.objectContaining({
      id: null,
      name: "Name",
      species: Species.HUMAN,
      sex: Sex.MALE,
      notes: "Notes"
    }));
  });

  it("Put character should call service and return data", async () => {
    fixture = TestBed.createComponent(Characters);
    component = fixture.componentInstance;

    const charactersService = TestBed.inject(CharactersService) as jasmine.SpyObj<CharactersService>;

    spyOn(component, "submitAddOrEdit").and.callThrough();
    spyOn(component, "updateCharacter").and.callThrough();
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
    component.species.setValue("Troll");
    component.sex.setValue("Female");
    component.notes.setValue("Edited notes");

    const saveButton = fixture.nativeElement.querySelector('[data-testid="save-button"]');
    saveButton.click();
    fixture.detectChanges();

    expect(component.editForm.valid).toBeTrue();
    expect(component.submitAddOrEdit).toHaveBeenCalledTimes(1);
    expect(component.updateCharacter).toHaveBeenCalledTimes(1);
    expect(component.openAddEditModal).toHaveBeenCalledTimes(1);
    expect(component.closeAddEditModal).toHaveBeenCalledTimes(1);

    expect(charactersService.putCharacter).toHaveBeenCalledTimes(1);
    expect(charactersService.putCharacter).toHaveBeenCalledOnceWith(jasmine.objectContaining({
      id: 1,
      name: "Updated name",
      species: Species.TROLL,
      sex: Sex.FEMALE,
      notes: "Edited notes"
    }));
  });

  it("Delete character should call service", async () => {
    fixture = TestBed.createComponent(Characters);
    component = fixture.componentInstance;

    const charactersService = TestBed.inject(CharactersService) as jasmine.SpyObj<CharactersService>;

    spyOn(component, "deleteCharacter").and.callThrough();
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

    expect(component.deleteCharacter).toHaveBeenCalledTimes(1);
    expect(component.openDeleteModal).toHaveBeenCalledTimes(1);
    expect(component.openDeleteModal).toHaveBeenCalledWith(1);
    expect(component.closeDeleteModal).toHaveBeenCalledTimes(1);

    expect(charactersService.deleteCharacter).toHaveBeenCalledTimes(1);
  });
});
