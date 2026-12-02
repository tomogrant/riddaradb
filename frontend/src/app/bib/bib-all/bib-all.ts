import { FormGroup, FormControl, ReactiveFormsModule } from "@angular/forms";
import { Component, computed, inject } from "@angular/core";
import { RouterModule, Router } from "@angular/router";
import { Mode } from "../../shared/Enums";
import { BibService } from "../common/bib.service";
import { IBib, PublicationType } from "../common/IBib";
import { BibMapper } from "../common/bib.mapper";
import { CommonModule } from "@angular/common";
import { IBibVm } from "../common/IBibVm";
import { debounceTime, distinctUntilChanged } from "rxjs";
import { PageHeader } from "../../page-header/page-header";
import { AuthService } from "../../auth/auth.service";
import { normaliseText } from "../../shared/text-normaliser";

@Component({
  selector: "app-bibs",
  imports: [CommonModule, RouterModule, ReactiveFormsModule, PageHeader],
  templateUrl: "./bib-all.html",
  styleUrl: "./bib-all.css",
})
export class BibAll {
  private bibService = inject(BibService);
  private bibMapper = inject(BibMapper);
  private router = inject(Router);
  private authService = inject(AuthService);

  $loggedIn = computed(() => this.authService.$loggedIn());

  bibs: IBib[] = [];

  bibsVm: IBibVm[] = [];
  primarySources: IBibVm[] = [];
  secondarySources: IBibVm[] = [];

  initialising: boolean = false;

  readonly PublicationType = PublicationType;
  readonly Mode = Mode;
  mode: Mode = Mode.NONE;

  filterForm = new FormGroup({
    filter: new FormControl("", { nonNullable: true }),
  });

  get filter() {
    return this.filterForm.get("filter") as FormControl;
  }

  ngOnInit() {
    this.displayBibs();

    this.filter.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged())
      .subscribe((value) => this.updateFilter(normaliseText(value)));
  }

  async addBib() {
    if (!await this.authService.isAuthenticated()) return;
    this.router.navigate([`bib/action/add`]);
  }

  updateFilter(searchTerm: string) {
    console.log("search term: " + searchTerm);
    //Filtered, alphabetised results based on search term.
    const filteredResults = this.bibsVm
      .filter(bib => {
        const searchableEntry = normaliseText(bib.bibliographyEntry
          .replaceAll("<i>", "")
          .replaceAll("</i>", "")
          .replaceAll("<em>", "")
          .replaceAll("</em>", ""));
         return searchableEntry.toLowerCase().includes(searchTerm.toLowerCase())
      })
      .sort((a, b) => a.bibliographyEntry.localeCompare(b.bibliographyEntry));

      console.log(filteredResults);

    //Further filter into primary and secondary bibliography entries
      this.primarySources = filteredResults.filter((bib) => bib.primarySource == true);
      this.secondarySources = filteredResults.filter((bib) => bib.primarySource == false);
  }

  //READ
  displayBibs() {
    this.initialising = true;
    this.bibService.getBibEntries().subscribe({
      next: (receivedBibs) => {
        this.initialising = false;
        this.bibs = receivedBibs;
        this.bibs.forEach((bib) => {
          this.bibsVm.push(this.bibMapper.mapDtoToVm(bib));
        });

        this.updateFilter("");
      },
      error: (err) => console.log("Error fetching bibs: " + JSON.stringify(err.error)),
    });
  }
}
