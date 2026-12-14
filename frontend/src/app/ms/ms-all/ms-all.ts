import {
  FormGroup,
  FormControl,
  ReactiveFormsModule,
  Validators,
  ValidatorFn,
  AbstractControl,
  ValidationErrors,
} from "@angular/forms";
import { Component, computed, DestroyRef, inject } from "@angular/core";
import { Modal } from "bootstrap";
import { RouterModule, Router } from "@angular/router";
import { MsService } from "../common/ms.service";
import { CommonModule } from "@angular/common";
import { IMs } from "../common/IMs";
import { IMsRepositoryVm } from "../common/IMsRepositoryVm";
import { Mode } from "../../shared/Enums";
import { IMsRepositoryDto } from "../common/IMsRepositoryDto";
import { debounceTime, distinctUntilChanged, takeUntil } from "rxjs";
import { PageHeader } from "../../page-header/page-header";
import { AuthService } from "../../auth/auth.service";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

@Component({
  selector: "app-ms-all",
  imports: [CommonModule, RouterModule, ReactiveFormsModule, PageHeader],
  templateUrl: "./ms-all.html",
  styleUrl: "./ms-all.css",
})
export class MsAll {
  private router = inject(Router);
  private msService = inject(MsService);
  private authService = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  //Forms
  protected editForm = new FormGroup({
    id: new FormControl<number | null>({ value: null, disabled: true }),
    name: new FormControl<string>("", {
      nonNullable: true,
      validators: [Validators.required, this.repositoryUnique()],
    }),
    city: new FormControl<string>("", { nonNullable: true, validators: Validators.required }),
    country: new FormControl<string>("", { nonNullable: true, validators: Validators.required }),
  });

  protected get id(): FormControl<number | null> {
    return this.editForm.controls.id;
  }

  protected get name(): FormControl<string> {
    return this.editForm.controls.name;
  }

  protected get city(): FormControl<string> {
    return this.editForm.controls.city;
  }

  protected get country(): FormControl<string> {
    return this.editForm.controls.country;
  }

  protected filterForm = new FormGroup({
    filter: new FormControl("", { nonNullable: true }),
  });

  protected get filter(): FormControl<string> {
    return this.filterForm.controls.filter;
  }

  //Variables
  protected $loggedIn = computed(() => this.authService.$loggedIn());
  protected $isAdmin = computed(() => this.authService.$isAdmin());
  protected showValidationErrors: boolean = false;
  private repoToDelete: number = 0;

  protected readonly Mode = Mode;
  protected mode: Mode = Mode.NONE;

  //Repository entry for editing and sending to the server
  private repositoryDto: IMsRepositoryDto = this.initialiseRepository();

  //Repositories received from the server for processing into VMs
  private repositoriesDto: IMsRepositoryDto[] = [];

  //VMs for display
  private repositoriesVm: IMsRepositoryVm[] = [];
  protected filteredRepositoriesVm: IMsRepositoryVm[] = [];

  //Manuscripts for assigning to repository VMs
  private mss: IMs[] = [];
  protected filteredMss: IMs[] = [];

  //Maps
  private repositoriesVmMap: Map<number, IMsRepositoryVm> = new Map<number, IMsRepositoryVm>();
  private msMap: Map<number, IMs> = new Map<number, IMs>();

  protected initialising: boolean = false;
  protected loading: boolean = false;

  ngOnInit() {
    this.displayRepositories();

    this.filter.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.updateFilter(value));
  }

  //Builds repository view models and assigns manuscripts to them
  //Alphabetises manuscripts and their repositories
  private sortManuscripts() {
    this.repositoriesVm = [];

    this.mss.forEach((ms) => {
      if (ms.id) this.msMap.set(ms.id, ms);
    });

    this.repositoriesDto.forEach((repoDto) => {
      var repoVm: IMsRepositoryVm = this.initialiseRepositoryVm();
      if (repoDto.id) repoVm.id = repoDto.id;
      repoVm.name = repoDto.name;
      repoVm.city = repoDto.city;
      repoVm.country = repoDto.country;

      repoDto.msIds.forEach((id) => {
        var ms = this.msMap.get(id);
        if (ms && ms.id && ms.shelfmark) {
          repoVm.manuscripts.push({
            id: ms.id,
            name: ms.name ?? null,
            shelfmark: ms.shelfmark,
          });
        }
      });

      repoVm.manuscripts.sort((a, b) => a.shelfmark.localeCompare(b.shelfmark));
      this.repositoriesVm.push(repoVm);
      this.repositoriesVmMap.set(repoVm.id, repoVm);
    });

    this.repositoriesVm.sort((a, b) => a.name.localeCompare(b.name));
  }

  protected async addRepository() {
    if (!await this.authService.isAuthenticated()) return;

    this.mode = Mode.ADD;
    this.editForm.reset();
    this.showValidationErrors = false;
    this.repositoryDto = this.initialiseRepository();
    this.openAddEditModal();
  }

  protected async editRepository(id: number) {
    if (!await this.authService.isAuthenticated()) return;

    this.mode = Mode.EDIT;
    this.editForm.reset();
    this.showValidationErrors = false;
    this.repositoryDto = this.initialiseRepository();
    const repo = this.repositoriesVmMap.get(id);
    if (repo) {
      this.id.setValue(repo.id);
      this.name.setValue(repo.name);
      this.city.setValue(repo.city);
      this.country.setValue(repo.country);
      this.repositoryDto.id = id;
    }
    this.openAddEditModal();
  }

  protected deleteRepository() {
    this.deleteMsRepository();
    this.closeDeleteModal();
  }

  protected async addManuscript(id: number) {
    if (!await this.authService.isAuthenticated()) return;

    this.router.navigate([`ms/action/add/${id}`]);
  }

  protected openAddEditModal() {
    var addEditModal = document.getElementById("addEditRepository");
    if (addEditModal != null) {
      var modal = Modal.getOrCreateInstance(addEditModal);
      if (modal != null) {
        modal.show();
      }
    }
  }

  protected closeAddEditModal() {
    var addEditModal = document.getElementById("addEditRepository");
    if (addEditModal != null) {
      var modal = Modal.getInstance(addEditModal);
      if (modal != null) {
        modal.hide();
      }
    }
  }

  protected async openDeleteModal(id: number) {
    if (!await this.authService.isAuthenticated()) return;

    this.repoToDelete = id;
    var deleteModal = document.getElementById("deleteRepo");
    if (deleteModal != null) {
      var modal = Modal.getOrCreateInstance(deleteModal);
      modal?.show();
    }
  }

  protected closeDeleteModal() {
    var deleteModal = document.getElementById("deleteRepo");
    if (deleteModal != null) {
      var modal = Modal.getInstance(deleteModal);
      modal?.hide();
    }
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

  private initialiseRepositoryVm() {
    return {
      id: 0,
      name: "",
      city: "",
      country: "",
      manuscripts: [],
      accordionOpen: false,
    };
  }

  protected updateFilter(searchTerm: string) {
    const cleanTerm = searchTerm?.trim().toLowerCase();

    if (!cleanTerm) {
      //
      this.filteredRepositoriesVm = this.repositoriesVm.map((repo) => ({
        ...repo,
        isExpanded: false,
      }));
      return;
    }

    console.log("Search term: " + cleanTerm);

    this.filteredRepositoriesVm = this.repositoriesVm
      .map((repo) => {
        //Keep only matching MSs
        const matchingManuscripts = repo.manuscripts.filter(
          (ms) => ms.shelfmark.toLowerCase().includes(cleanTerm) || ms.name?.toLowerCase().includes(cleanTerm),
        );

        //Return a shallow copy of the repository with the filtered MS list
        return {
          ...repo,
          manuscripts: matchingManuscripts,
          accordionOpen: matchingManuscripts.length > 0,
        };
      })
      //Exclude repositories that end up with zero matching MSs
      .filter((repo) => repo.manuscripts.length > 0);
  }

  protected submitAddOrEdit() {
    this.name.updateValueAndValidity();
    this.city.updateValueAndValidity();
    this.country.updateValueAndValidity();

    if (this.editForm.valid) {
      this.repositoryDto.name = this.name.value;
      this.repositoryDto.city = this.city.value;
      this.repositoryDto.country = this.country.value;

      if (this.mode === Mode.ADD) {
        this.postMsRepository();
      } else if (this.mode === Mode.EDIT) {
        this.updateMsRepository();
      }
    } else {
      this.showValidationErrors = true;
    }
  }

  //CREATE
  private postMsRepository() {
    this.loading = true;
    this.msService.postMsRepository(this.repositoryDto).subscribe({
      next: (repo) => {
        this.msService.invalidateCache();
        this.loading = false;
        this.closeAddEditModal();
        console.log("Saved successfully: " + repo);
        if (!repo.id) return;
        //Add new repo to collection and repo map
        var repoVm: IMsRepositoryVm = {
          id: repo.id,
          name: repo.name.trim(),
          city: repo.city.trim(),
          country: repo.country.trim(),
          manuscripts: [],
          accordionOpen: false,
        };

        this.repositoriesVm.push(repoVm);
        this.repositoriesVmMap.set(repoVm.id, repoVm);
        this.repositoriesVm.sort((a, b) => a.name.localeCompare(b.name));
        this.updateFilter("");
      },
      error: (err) => {
        this.loading = false;
        this.closeAddEditModal();
        console.log("Problem with saving: " + JSON.stringify(err));
      },
    });
  }

  //READ
  private displayRepositories() {
    this.initialising = true;
    this.msService.getMsRepositories().subscribe({
      next: (receivedRepositories) => {
        this.repositoriesDto = receivedRepositories;
        this.msService.getMsEntries().subscribe({
          next: (receivedManuscripts) => {
            this.initialising = false;
            this.mss = receivedManuscripts;
            this.sortManuscripts();
            this.updateFilter("");
          },
          error: (err) => {
            this.initialising = false;
            console.log("Error fetching mss: " + JSON.stringify(err));
          },
        });
      },
      error: (err) => {
        this.initialising = false;
        console.log("Error fetching repositories: " + JSON.stringify(err));
      },
    });
  }

  //UPDATE
  private updateMsRepository() {
    this.loading = true;
    this.msService.putMsRepository(this.repositoryDto).subscribe({
      next: (repo) => {
        this.msService.invalidateCache();
        this.loading = false;
        this.closeAddEditModal();
        console.log("Updated successfully! " + repo);
        var repoToChange = this.repositoriesVm.find((repoInCollection) => repoInCollection.id == repo.id);
        if (repoToChange) {
          repoToChange.name = repo.name.trim();
          repoToChange.city = repo.city.trim();
          repoToChange.country = repo.country.trim();
          this.repositoriesVmMap.set(repoToChange.id, repoToChange);
          this.repositoriesVm.sort((a, b) => a.name.localeCompare(b.name));
          this.updateFilter("");
        }
      },
      error: (err) => {
        this.loading = false;
        this.closeAddEditModal();
        console.log("Problem with saving: " + JSON.stringify(err.error));
      },
    });
  }

  //DELETE
  protected deleteMsRepository() {
    this.msService.deleteMsRepository(this.repoToDelete).subscribe({
      next: () => {
        this.msService.invalidateCache();
        var repoIndex = this.repositoriesVm.findIndex((repoVm) => repoVm.id == this.repoToDelete);
        console.log("Repo index: " + repoIndex);
        this.repositoriesVm.splice(repoIndex, 1);
        this.repositoriesVmMap.delete(this.repoToDelete);
        this.repositoriesVm.sort((a, b) => a.name.localeCompare(b.name));
        this.updateFilter("");
      },
      error: (err) => {
        console.log("Problem deleting; " + JSON.stringify(err.error));
      },
    });
  }

  private repositoryUnique(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = String(control.value ?? "")
        .trim()
        .toLowerCase();

      if (!value) {
        return null;
      }

      const duplicate = this.repositoriesDto.find(
        (dto) => dto.name.trim().toLowerCase() === value && dto.id !== control.parent?.get("id")?.value,
      );

      return duplicate ? { repositoryNotUnique: true } : null;
    };
  }
}
