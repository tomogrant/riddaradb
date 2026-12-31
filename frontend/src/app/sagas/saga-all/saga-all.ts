import { Component, computed, DestroyRef, inject, OnInit } from "@angular/core";
import { PageHeader } from "../../page-header/page-header";
import { RouterModule, Router } from "@angular/router";
import { CommonModule } from "@angular/common";
import { SagaService } from "../common/saga.service";
import { ISagaTitleDto } from "../common/ISagaTitleDto";
import { AuthService } from "../../auth/auth.service";
import { FormControl, FormGroup, ReactiveFormsModule } from "@angular/forms";
import { debounceTime, distinctUntilChanged } from "rxjs";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { normaliseText } from "../../shared/text-normaliser";
import { ISagaDetailsDto } from "../common/ISagaDetailsDto";

export enum ActiveSort{
  SORT_ALPHABETICALLY = "SORT_ALPHABETICALLY",
  SORT_BY_AGE = "SORT_BY_AGE"
}

@Component({
  selector: "app-sagas",
  imports: [CommonModule, RouterModule, PageHeader, ReactiveFormsModule],
  templateUrl: "./saga-all.html",
  styleUrl: "./saga-all.css",
})
export class SagaAll implements OnInit {
  private sagaService = inject(SagaService);
  private router = inject(Router);
  private authService = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  $loggedIn = computed(() => this.authService.$loggedIn());

  protected readonly ActiveSort= ActiveSort;
  activeSort: ActiveSort = ActiveSort.SORT_ALPHABETICALLY;

  protected filterForm = new FormGroup({
    filter: new FormControl("", { nonNullable: true }),
  });

  protected get filter() {
    return this.filterForm.get("filter") as FormControl;
  }

  private sagas: ISagaDetailsDto[] = [];
  protected filteredSagas: ISagaDetailsDto[] = [];

  initialising: boolean = false;

  ngOnInit() {
    this.filter.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.updateFilter(normaliseText(value)));

    this.getSagas();
  }

  sortAlphabetically(){
    this.filteredSagas.sort((a, b) => a.title.localeCompare(b.title));  
    this.activeSort = ActiveSort.SORT_ALPHABETICALLY;

  }

  sortByAge(){
    this.filteredSagas.sort((a, b) => a.title.localeCompare(b.title))
    .sort((a, b) => a.earliestMsDate.localeCompare(b.earliestMsDate)); 
    this.activeSort = ActiveSort.SORT_BY_AGE; 
  }

  //---------------
  //     CRUD
  //---------------

  async addSaga() {
    if (!(await this.authService.isAuthenticated())) return;

    this.router.navigate([`sagas/action/add`]);
  }

  //READ
  getSagas() {
    this.initialising = true;
    this.sagaService.getSagaDetails().subscribe({
      next: (receivedSagas) => {
        this.initialising = false;
        this.sagas = receivedSagas;

        this.updateFilter();
        this.sortAlphabetically();
      },
      error: (err) => console.log("Error fetching sagas: " + JSON.stringify(err.error)),
    });
  }

  private updateFilter(searchTerm: string = "") {
    console.log("Filter changed");
    console.log("Filter value: " + searchTerm);
    this.filteredSagas = this.sagas.filter(
      (saga) =>
        normaliseText(saga.title).includes(searchTerm) || normaliseText(saga.translatedTitle).includes(searchTerm),
    );
    console.log("Filtered sagas: " + JSON.stringify(this.filteredSagas));
  }
}
