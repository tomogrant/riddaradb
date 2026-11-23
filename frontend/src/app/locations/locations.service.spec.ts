import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting, HttpTestingController } from "@angular/common/http/testing";
import { LocationsService } from "./locations.service";
import { ILocation } from "./ILocation";
import { Continent } from "./Continent";
import { ILocationName } from "./ILocationName";

describe("LocationsService", () => {
  let service: LocationsService;
  let httpMock: HttpTestingController;

  let location: ILocation = {
    id: 1, 
    name: "Name",
    translation: "Translation",
    continent: Continent.EUROPE,
    notes: "",
    locationCharacterDtos: [],
    sagaVersionIds: []
  }

  let locations: ILocation[] = [location];

  let locationName: ILocationName = {
    id: 1,
    name: "Location name",
    translation: "Translation"
  }

  let locationNames: ILocationName[] = [locationName];

  const getLocationsUrl = "/api/locations/getlocations";
  const getLocationNamesUrl = "/api/locations/getlocationnames";
  const postLocationUrl = "/api/locations/postlocation";
  const putLocationUrl = "/api/locations/putlocation";
  const deleteLocationUrl = "/api/locations/deletelocation/1";

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(LocationsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  it("service should be created", () => {
    expect(service).toBeTruthy();
  });

  it("getLocations should return data", () => {
    service.getLocations().subscribe((result) => {
      expect(result).toBeTruthy();
      expect(result.length).toBeGreaterThanOrEqual(1);
      expect(Array.isArray(result)).toBeTrue();
      expect(result.every(isLocation)).toBeTrue();
    });

    const req = httpMock.expectOne(getLocationsUrl);
    expect(req.request.method).toBe("GET");

    req.flush(locations);
  });

  it("getLocationNames should return data", () => {
    service.getLocationNames().subscribe((result) => {
      expect(result).toBeTruthy();
      expect(result.length).toBeGreaterThanOrEqual(1);
      expect(Array.isArray(result)).toBeTrue();
    });

    const req = httpMock.expectOne(getLocationNamesUrl);
    expect(req.request.method).toBe("GET");

    req.flush(locationNames);
  });

  it("postLocation should post and return data", () => {
    service.postLocation(location).subscribe((result) => {
      expect(result).toBeTruthy();
      expect(isLocation(result)).toBeTrue();
    });

    const req = httpMock.expectOne(postLocationUrl);
    expect(req.request.method).toBe("POST");

    req.flush(location);
  });

  it("putLocation should put and return data", () => {
    service.putLocation(location).subscribe((result) => {
      expect(result).toBeTruthy();
      expect(isLocation(result)).toBeTrue();
    });

    const req = httpMock.expectOne(putLocationUrl);
    expect(req.request.method).toBe("PUT");

    req.flush(location);
  });

  it("deleteLocation should delete and return data", () => {
    service.deleteLocation(1).subscribe((result) => {
      expect(result).toBeNull();
    });

    const req = httpMock.expectOne(deleteLocationUrl);
    expect(req.request.method).toBe("DELETE");

    req.flush(null);
  });
});

function isLocation(obj: unknown): obj is ILocation {
  return typeof obj === "object" && obj !== null && "name" in obj && "locationCharacterDtos" in obj;
}
