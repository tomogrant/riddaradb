import { Component, computed, DestroyRef, inject, OnInit, Signal, signal } from "@angular/core";
import { PageHeader } from "../page-header/page-header";
import { ILocation } from "./ILocation";
import { LocationsService } from "./locations.service";
import { ISagaVersionTitleDto } from "../sagas/common/ISagaVersionTitleDto";
import { SagaService } from "../sagas/common/saga.service";
import { AuthService } from "../auth/auth.service";
import { debounceTime, distinctUntilChanged, firstValueFrom } from "rxjs";
import { Mode } from "../shared/Enums";
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from "@angular/forms";
import { Continent } from "./Continent";
import { Collapse, Modal } from "bootstrap";
import { CharactersService } from "../characters/characters.service";
import { ICharacterName } from "../characters/ICharacterName";
import { debounce, form, FormField } from "@angular/forms/signals";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { normaliseText } from "../shared/text-normaliser";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { QuillModule } from "ngx-quill";

@Component({
  selector: "app-locations",
  imports: [PageHeader, ReactiveFormsModule, FormField, RouterLink, QuillModule],
  templateUrl: "./locations.html",
  styleUrl: "./locations.css",
})
export class Locations implements OnInit {
  private locationsService = inject(LocationsService);
  private sagaService = inject(SagaService);
  private authService = inject(AuthService);
  private charactersService = inject(CharactersService);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);

  protected $loggedIn = computed(() => this.authService.$loggedIn());

  private fragment: string | null = null;

  private location: ILocation = this.initialiseLocation();
  private locationToDelete: number = 0;
  protected locationsPerPage: number = 50;
  protected $currentPage = signal<number>(1);

  protected $pageText = computed(() => {
    const currentPage = this.$currentPage();
    const totalLength = this.$filteredLocations().length;

    const bottomRange = (currentPage - 1) * this.locationsPerPage + 1;
    const topRange = Math.min(currentPage * totalLength, totalLength);

    return totalLength ? `Displaying ${bottomRange}-${topRange} of ${totalLength} locations.` : "";
  });

  protected filteredCharacters: {
    form: FormGroup;
    index: number;
  }[] = [];

  protected filteredSagaVersionTitles: ISagaVersionTitleDto[] = [];

  private characters: ICharacterName[] = [];
  protected charTrackingId: number = 0;

  protected $sagaVersionTitles = signal<ISagaVersionTitleDto[]>([]);

  protected selectAContinentText: string = "Select a continent:";
  protected continentsUi: string[] = [];

  protected readonly Mode = Mode;
  protected mode: Mode = Mode.NONE;

  protected initialising: boolean = false;
  protected loading: boolean = false;
  protected showValidationErrors: boolean = false;

  protected $locations = signal<ILocation[]>([]);

  protected $filters = signal({
    continentsFilter: [] as string[],
    sagaVersionFilter: [] as number[],
  });

  //Filtered locations
  private $filteredLocations = computed(() => {
    let results = this.$locations();
    const filters = this.$filters();
    const searchTerm = normaliseText(this.$searchForm.searchTerm().value());

    results = results.filter(
      (location) =>
        //Continents filter
        (!filters.continentsFilter.length ||
          filters.continentsFilter.includes(this.mapContinentToUi(location.continent))) &&
        //Saga version filter
        (!filters.sagaVersionFilter.length ||
          location.sagaVersionIds.some((id) => filters.sagaVersionFilter.includes(id))) &&
        //Search bar
        (normaliseText(location.name).includes(searchTerm) ||
          normaliseText(location.translation).includes(searchTerm) ||
          normaliseText(location.notes).includes(searchTerm)),
    );

    return results;
  });

  //Locations coupled with saga versions for display
  private $locationsWithSagas = computed(() => {
    return [...this.$filteredLocations()].map((location) => ({
      ...location,
      sagaVersions: this.$sagaVersionTitles().filter((sagaVersion) => location.sagaVersionIds.includes(sagaVersion.id)),
    }));
  });

  //Locations and sagas paginated
  protected $locationsPaginated = computed(() => {
    const startIndex = (this.$currentPage() - 1) * this.locationsPerPage;
    const endIndex = startIndex + this.locationsPerPage;

    return this.$locationsWithSagas().slice(startIndex, endIndex);
  });

  protected $totalPages: Signal<number> = computed(() => {
    const pages = Math.ceil(this.$locationsWithSagas().length / this.locationsPerPage);

    return pages ? pages : 1;
  });

  protected $pagesIterable = computed(() => {
    return Array.from(
      {
        length: this.$totalPages(),
      },
      (val, i) => i + 1,
    );
  });

  protected $continentFilterActive = computed(() => {
    return this.$filters().continentsFilter.length > 0;
  });

  protected $sagaVersionFilterActive = computed(() => {
    return this.$filters().sagaVersionFilter.length > 0;
  });

  //Forms
  protected $searchModel = signal({
    searchTerm: "",
  });

  protected $searchForm = form(this.$searchModel, (schemaPath) => {
    debounce(schemaPath.searchTerm, 250);
  });

  protected editForm = new FormGroup({
    id: new FormControl<number | null>({ value: null, disabled: true }),
    name: new FormControl<string>("", {
      nonNullable: true,
      validators: [Validators.required],
    }),
    translation: new FormControl<string>("", { nonNullable: true, validators: Validators.required }),
    continent: new FormControl<string>(this.selectAContinentText, {
      nonNullable: true,
      validators: this.continentNotSelected(),
    }),
    notes: new FormControl<string>("", { nonNullable: true }),
    characterFormFilter: new FormControl<string>("", { nonNullable: true }),
    characterForms: new FormArray<FormGroup>([]),
    sagaVersionFormFilter: new FormControl<string>("", { nonNullable: true }),
    sagaVersionIds: new FormControl<number[]>([], { nonNullable: true }),
  });

  protected get id(): FormControl<number | null> {
    return this.editForm.controls.id;
  }

  protected get name(): FormControl<string> {
    return this.editForm.controls.name;
  }

  protected get translation(): FormControl<string> {
    return this.editForm.controls.translation;
  }

  protected get continent(): FormControl<string> {
    return this.editForm.controls.continent;
  }

  protected get notes(): FormControl<string> {
    return this.editForm.controls.notes;
  }

  protected get characterFormFilter(): FormControl<string> {
    return this.editForm.controls.characterFormFilter;
  }

  protected get characterForms(): FormArray<FormGroup> {
    return this.editForm.controls.characterForms;
  }

  protected get sagaVersionFormFilter(): FormControl<string> {
    return this.editForm.controls.sagaVersionFormFilter;
  }

  protected get sagaVersionIds(): FormControl<number[]> {
    return this.editForm.controls.sagaVersionIds;
  }

  ngOnInit(): void {
    this.initialise();
  }

  private async initialise() {
    this.route.fragment.subscribe((frag) => {
      this.fragment = frag;
    });

    this.initialising = true;

    await this.getCharacterNames();
    await this.getSagaVersionTitles();
    await this.getLocations();

    this.initialising = false;

    Object.values(Continent).forEach((continent) => {
      this.continentsUi.push(this.mapContinentToUi(continent));
    });

    this.characterFormFilter.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (value) => this.updateCharacterFormFilter(value ? String(value).trim().toLowerCase() : ""),
      });

    this.sagaVersionFormFilter.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (value) => this.updateSagaVersionFormFilter(value ? String(value).trim().toLowerCase() : ""),
      });

    //Page has been accessed from saga; highlight requested entry
    if (
      this.fragment &&
      /^\d+$/.test(this.fragment) &&
      Number.isSafeInteger(Number(this.fragment)) &&
      Number(this.fragment) > 0
    ) {
      const locationIndex = this.$locations().findIndex((loc) => loc.id === Number(this.fragment));

      if (locationIndex > -1) {
        this.$currentPage.set(Math.floor(locationIndex / this.locationsPerPage) + 1);

        this.scrollToLocation();
      }
    }
  }

  protected async addLocation() {
    if (!(await this.authService.isAuthenticated())) return;

    this.mode = Mode.ADD;
    this.editForm.reset();
    this.updateSagaVersionFormFilter("");
    this.showValidationErrors = false;
    this.location = this.initialiseLocation();
    this.populateCharacterForms();
    this.hideAccordion();
    this.openAddEditModal();
  }

  protected async editLocation(id: number) {
    if (!(await this.authService.isAuthenticated())) return;

    this.mode = Mode.EDIT;
    this.editForm.reset();
    this.updateSagaVersionFormFilter("");
    this.showValidationErrors = false;
    this.hideAccordion();
    const location = this.$locations().find((loc) => loc.id === id);

    if (location) {
      this.location = location;
      this.editForm.patchValue({
        id: this.location.id,
        name: this.location.name,
        translation: this.location.translation,
        continent: this.mapContinentToUi(this.location.continent),
        notes: this.location.notes,
        sagaVersionIds: this.location.sagaVersionIds,
      });

      this.populateCharacterForms();
      this.openAddEditModal();
    } else {
      console.log("Location cannot be found!");
    }
  }

  protected mapContinentToUi(continent: Continent): string {
    switch (continent) {
      case Continent.EUROPE:
        return "Europe";
      case Continent.ASIA:
        return "Asia";
      case Continent.AFRICA:
        return "Africa";
      case Continent.UNKNOWN:
        return "Unknown";
      default:
        console.log("Continent cannot be mapped to UI!");
        return "";
    }
  }

  protected mapContinentFromUi(continent: string): Continent {
    switch (continent) {
      case "Europe":
        return Continent.EUROPE;
      case "Asia":
        return Continent.ASIA;
      case "Africa":
        return Continent.AFRICA;
      case "Unknown":
        return Continent.UNKNOWN;
      default:
        console.log("Continent cannot be mapped from UI!");
        return Continent.UNKNOWN;
    }
  }

  private scrollToLocation() {
    setTimeout(() => {
      const locationRowId = `entry-${this.fragment}`;
      const locationRow = document.getElementById(locationRowId);

      if (locationRow) {
        locationRow.scrollIntoView({ behavior: "smooth", block: "center" });
        locationRow.classList.add("highlight-row");
      }
    }, 100);
  }

  protected goToPage(page: number) {
    if (page >= 1 && page <= this.$totalPages()) {
      this.$currentPage.update(() => page);
    }
  }

  protected clearAllFilters() {
    this.$filters.update((current) => {
      return {
        ...current,
        continentsFilter: [],
        sagaVersionFilter: [],
      };
    });

    this.$searchForm.searchTerm().value.set("");
    this.$currentPage.set(1);
  }

  protected toggleContinentFilter(continent: string) {
    this.$filters.update((current) => {
      const continentsFilter = current.continentsFilter.includes(continent)
        ? current.continentsFilter.filter((continentInFilter) => continentInFilter !== continent)
        : [...current.continentsFilter, continent];

      this.$currentPage.set(1);

      return { ...current, continentsFilter };
    });
  }

  protected continentCheckboxChecked(continent: string) {
    return this.$filters().continentsFilter.includes(continent);
  }

  protected clearContinentFilter() {
    this.$filters.update((current) => ({
      ...current,
      continentsFilter: [],
    }));

    this.$currentPage.set(1);
  }

  protected toggleSagaVersionFilter(sagaVersionId: number) {
    this.$filters.update((current) => {
      const sagaVersionFilter = current.sagaVersionFilter.includes(sagaVersionId)
        ? current.sagaVersionFilter.filter((idInFilter) => idInFilter !== sagaVersionId)
        : [...current.sagaVersionFilter, sagaVersionId];

      this.$currentPage.set(1);

      return { ...current, sagaVersionFilter };
    });
  }

  protected sagaVersionCheckboxChecked(sagaVersionId: number) {
    return this.$filters().sagaVersionFilter.includes(sagaVersionId);
  }

  protected clearSagaVersionFilter() {
    this.$filters.update((current) => ({
      ...current,
      sagaVersionFilter: [],
    }));

    this.$currentPage.set(1);
  }

  private initialiseLocation(): ILocation {
    return {
      id: null,
      name: "",
      translation: "",
      continent: Continent.UNKNOWN,
      notes: "",
      locationCharacterDtos: [],
      sagaVersionIds: [],
    };
  }

  private populateCharacterForms() {
    this.characterForms.clear();
    this.characters.forEach((char) => {
      const characterForm = this.createCharacterForm(char);
      this.configureCharacterForm(characterForm);
      this.characterForms.push(characterForm);

      this.updateCharacterFormFilter("");
    });
  }

  private createCharacterForm(char: ICharacterName): FormGroup {
    const charAssignedToLocation = this.location.locationCharacterDtos.find(
      (character) => character.characterId == char.id,
    );
    const selected = !!charAssignedToLocation;

    return new FormGroup({
      trackingId: new FormControl<number>({ value: this.charTrackingId++, disabled: true }),
      charId: new FormControl<number | null>({ value: char.id, disabled: true }),
      name: new FormControl<string>({ value: char.name, disabled: true }),
      significantAssociation: new FormControl<boolean>(
        { value: charAssignedToLocation ? charAssignedToLocation.significantAssociation : false, disabled: !selected },
        Validators.required,
      ),
      selected: new FormControl<boolean>(selected),
    });
  }

  private configureCharacterForm(form: FormGroup) {
    form
      .get("selected")
      ?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((selected) => {
        const significantAssociation = form.get("significantAssociation");

        if (selected) {
          significantAssociation?.enable();
        } else {
          significantAssociation?.setValue(false);
          significantAssociation?.disable();
        }
      });
  }

  private updateCharacterFormFilter(searchTerm: string) {
    this.filteredCharacters = this.characterForms.controls
      .map((form, index) => ({ form: form, index: index }))
      .filter((form) => normaliseText(String(form.form.get("name")?.value)).includes(normaliseText(searchTerm)));
  }

  protected updateSagaVersionFormFilter(searchTerm: string) {
    this.filteredSagaVersionTitles = this.$sagaVersionTitles().filter((saga) =>
      normaliseText(saga.title).includes(normaliseText(searchTerm)),
    );
  }

  protected sagaVersionChecked(id: number): boolean {
    return this.sagaVersionIds.value.includes(id);
  }

  protected toggleSagaVersion(id: number) {
    const ids: number[] = this.sagaVersionIds.value;

    //If sagaIds form includes id, filter it out. If not, add it.
    this.sagaVersionIds.setValue(ids.includes(id) ? ids.filter((idsInForm) => idsInForm !== id) : [...ids, id]);
  }

  protected openAddEditModal() {
    var addEditModal = document.getElementById("addEditLocation");
    if (addEditModal != null) {
      var modal = Modal.getOrCreateInstance(addEditModal);
      if (modal != null) {
        modal.show();
      }
    }
  }

  protected closeAddEditModal() {
    var addEditModal = document.getElementById("addEditLocation");
    if (addEditModal != null) {
      var modal = Modal.getInstance(addEditModal);
      if (modal != null) {
        modal.hide();
      }
    }
  }

  protected async openDeleteModal(id: number) {
    if (!(await this.authService.isAuthenticated())) return;

    this.locationToDelete = id;
    var deleteModal = document.getElementById("deleteLocation");
    if (deleteModal != null) {
      var modal = Modal.getOrCreateInstance(deleteModal);
      modal?.show();
    }
  }

  protected closeDeleteModal() {
    var deleteModal = document.getElementById("deleteLocation");
    if (deleteModal != null) {
      var modal = Modal.getInstance(deleteModal);
      modal?.hide();
    }
  }

  private hideAccordion() {
    const accordions = document.querySelectorAll("#addEditLocation .accordion-collapse");

    accordions.forEach((element) => {
      const accordionInstance = Collapse.getOrCreateInstance(element, { toggle: false });
      if (accordionInstance) accordionInstance.hide();
    });
  }

  protected submitAddOrEdit() {
    this.name.updateValueAndValidity();
    this.translation.updateValueAndValidity();
    this.continent.updateValueAndValidity();

    if (this.editForm.valid) {
      this.location.name = this.name.value.trim();
      this.location.translation = this.translation.value.trim();
      this.location.continent = this.mapContinentFromUi(this.continent.value);
      this.location.notes = this.notes.value
        .replaceAll(/<\/?p[^>]*>/g, "")
        .replaceAll(/((?:&nbsp;)*)&nbsp;/g, "$1 ")
        .trim();
      this.location.sagaVersionIds = this.sagaVersionIds.value;

      const characterFormsRaw = this.characterForms.getRawValue();

      this.location.locationCharacterDtos = characterFormsRaw
        .filter((form) => form["selected"])
        .map((form) => ({
          characterId: form["charId"],
          significantAssociation: form["significantAssociation"],
        }));

      if (this.mode === Mode.ADD) {
        this.postLocation();
      } else if (this.mode === Mode.EDIT) {
        this.updateLocation();
      }
    } else {
      this.showValidationErrors = true;
    }
  }

  private async getLocations() {
    const locations = await firstValueFrom(this.locationsService.getLocations()).catch((err) => {
      console.log("Error fetching locations: " + JSON.stringify(err));
    });

    if (locations) {
      locations.forEach((location) => {
        location.locationCharacterDtos = location.locationCharacterDtos
          .map((dto) => ({
            ...dto,
            characterName: this.characters.find((char) => char.id === dto.characterId)?.name,
          }))
          .sort((a, b) => (a.characterName ?? "").localeCompare(b.characterName ?? ""));
      });
      this.$locations.set(locations.sort((a, b) => a.name.localeCompare(b.name)));
    }

    console.log(locations);
  }

  private async getCharacterNames() {
    const characters = await firstValueFrom(this.charactersService.getCharacterNames()).catch((err) => {
      console.log("Error fetching characters: " + JSON.stringify(err));
    });

    if (characters) {
      this.characters = characters.sort((a, b) => a.name.localeCompare(b.name));
    }
  }

  private async getSagaVersionTitles() {
    const sagaVersionTitles = await firstValueFrom(this.sagaService.getSagaVersionTitles()).catch((err) => {
      console.log("Error fatching sagas: " + JSON.stringify(err));
    });

    if (sagaVersionTitles) {
      this.$sagaVersionTitles.set(
        sagaVersionTitles
          .filter((saga) => this.$loggedIn() || saga.published)
          .sort((a, b) => a.title.localeCompare(b.title)),
      );
      this.updateSagaVersionFormFilter("");
    }
  }

  private postLocation() {
    this.loading = true;
    this.locationsService.postLocation(this.location).subscribe({
      next: (location) => {
        this.loading = false;
        this.closeAddEditModal();
        console.log("Saved successfully: " + JSON.stringify(location));
        if (!location.id) return;

        this.$locations.update((current) => {
          const next = [...current];
          location.locationCharacterDtos.forEach((dto) => {
            dto.characterName = this.characters.find((char) => char.id === dto.characterId)?.name;
          });
          next.push(location);
          next.sort((a, b) => a.name.localeCompare(b.name));
          return next;
        });
      },
      error: (err) => {
        this.loading = false;
        this.closeAddEditModal();
        console.log("Problem with saving: " + JSON.stringify(err));
      },
    });
  }

  private updateLocation() {
    this.loading = true;
    this.locationsService.putLocation(this.location).subscribe({
      next: (location) => {
        this.loading = false;
        this.closeAddEditModal();
        console.log("Updated successfully: " + JSON.stringify(location));
        if (!location.id) return;

        this.$locations.update((current) => {
          let next = [...current];

          location.locationCharacterDtos.forEach((dto) => {
            dto.characterName = this.characters.find((char) => char.id === dto.characterId)?.name;
          });

          const locationIndex = next.findIndex((loc) => loc.id === location.id);
          if (locationIndex !== -1) {
            next[locationIndex] = location;
            next.sort((a, b) => a.name.localeCompare(b.name));
          }

          return next;
        });
      },
      error: (err) => {
        this.loading = false;
        this.closeAddEditModal();
        console.log("Problem with updating: " + JSON.stringify(err));
      },
    });
  }

  protected deleteLocation() {
    this.closeDeleteModal();

    this.locationsService.deleteLocation(this.locationToDelete).subscribe({
      next: () => {
        const deletedLocationIndex = this.$locations().findIndex((loc) => loc.id === this.locationToDelete);
        if (deletedLocationIndex >= 0) {
          this.$locations.update((current) => {
            const next = [...current];
            next.splice(deletedLocationIndex, 1);
            return next;
          });
        }
      },
      error: (err) => console.log("problem with deleting location: " + JSON.stringify(err)),
    });
  }

  private continentNotSelected(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;

      if (!value) {
        return null;
      }

      if (value === this.selectAContinentText) {
        return { continentNotSelected: true };
      } else {
        return null;
      }
    };
  }
}
