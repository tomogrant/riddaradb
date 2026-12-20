import { ComponentFixture, TestBed } from "@angular/core/testing";

import { Login } from "./login";
import { ActivatedRoute, convertToParamMap } from "@angular/router";
import { of } from "rxjs";

describe("Login", () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let activatedRouteMock: any;

  beforeEach(async () => {
    activatedRouteMock = {
      fragment: of(""),
    };

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: activatedRouteMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
