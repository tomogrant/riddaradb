import { TestBed } from "@angular/core/testing";
import { CharactersService } from "./characters.service";
import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting, HttpTestingController } from "@angular/common/http/testing";
import { ICharacter } from "./ICharacter";
import { Species } from "./Species";
import { Sex } from "./Sex";
import { ICharacterName } from "./ICharacterName";

describe("CharactersService", () => {
  let service: CharactersService;
  let httpMock: HttpTestingController;

  let character: ICharacter = {
    id: 1, 
    name: "Name",
    species: Species.HUMAN,
    sex: Sex.MALE,
    notes: "",
    characterLocationDtos: [],
    sagaVersionIds: []
  }

  let characters: ICharacter[] = [character];

  let characterName: ICharacterName = {
    id: 1,
    name: "Character name"
  }

  let characterNames: ICharacterName[] = [characterName];

  const getCharactersUrl = "/api/characters/getcharacters";
  const getCharacterNamesUrl = "/api/characters/getcharacternames";
  const postCharacterUrl = "/api/characters/postcharacter";
  const putCharacterUrl = "/api/characters/putcharacter";
  const deleteCharacterUrl = "/api/characters/deletecharacter/1";

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CharactersService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  it("service should be created", () => {
    expect(service).toBeTruthy();
  });

  it("getCharacters should return data", () => {
    service.getCharacters().subscribe((result) => {
      expect(result).toBeTruthy();
      expect(result.length).toBeGreaterThanOrEqual(1);
      expect(Array.isArray(result)).toBeTrue();
      expect(result.every(isCharacter)).toBeTrue();
    });

    const req = httpMock.expectOne(getCharactersUrl);
    expect(req.request.method).toBe("GET");

    req.flush(characters);
  });

  it("getCharacterNames should return data", () => {
    service.getCharacterNames().subscribe((result) => {
      expect(result).toBeTruthy();
      expect(result.length).toBeGreaterThanOrEqual(1);
      expect(Array.isArray(result)).toBeTrue();
    });

    const req = httpMock.expectOne(getCharacterNamesUrl);
    expect(req.request.method).toBe("GET");

    req.flush(characterNames);
  });

  it("postCharacter should post and return data", () => {
    service.postCharacter(character).subscribe((result) => {
      expect(result).toBeTruthy();
      expect(isCharacter(result)).toBeTrue();
    });

    const req = httpMock.expectOne(postCharacterUrl);
    expect(req.request.method).toBe("POST");

    req.flush(character);
  });

  it("putCharacter should put and return data", () => {
    service.putCharacter(character).subscribe((result) => {
      expect(result).toBeTruthy();
      expect(isCharacter(result)).toBeTrue();
    });

    const req = httpMock.expectOne(putCharacterUrl);
    expect(req.request.method).toBe("PUT");

    req.flush(character);
  });

  it("deleteCharacter should delete and return data", () => {
    service.deleteCharacter(1).subscribe((result) => {
      expect(result).toBeNull();
    });

    const req = httpMock.expectOne(deleteCharacterUrl);
    expect(req.request.method).toBe("DELETE");

    req.flush(null);
  });
});

function isCharacter(obj: unknown): obj is ICharacter {
  return typeof obj === "object" && obj !== null && "name" in obj && "characterLocationDtos" in obj;
}
