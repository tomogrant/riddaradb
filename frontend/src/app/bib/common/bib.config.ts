import { PublicationType } from "./IBib";

export type EditFormConfig = Record<
  PublicationType,
  {
    includeAuthors: boolean;
    includeEditors: boolean;
    includeTranslators: boolean;
    includeTitle: boolean;
    includeUrl: boolean;
    includeBookEditors: boolean;
    includeBook: boolean;
    includeBookSeries: boolean;
    includeVolume: boolean;
    includeNumOfVolumes: boolean;
    includePlaceOfPublication: boolean;
    includePublisher: boolean;
    includePublicationYear: boolean;
    includePageNumbers: boolean;
    includeRecommended: boolean;
    includeDescription: boolean;
    includeSagas: boolean;

    requireAuthorsEditorsTranslators: boolean;
    requireAuthorOrEditor: boolean;
    requireAuthors: boolean;
    requireEditors: boolean;
    requireTranslators: boolean;
    requireTitle: boolean;
    requireUrl: boolean;
    requireBookEditors: boolean;
    requireBook: boolean;
    requirePlaceOfPublication: boolean;
    requirePublisher: boolean;
    requirePublicationYear: boolean;
    requirePageNumbers: boolean;

    titleHasItalics: boolean;
  }
>;

export const editFormConfigs: EditFormConfig = {
  [PublicationType.UNDEFINED]: {
    includeAuthors: false,
    includeEditors: false,
    includeTranslators: false,
    includeTitle: false,
    includeUrl: false,
    includeBookEditors: false,
    includeBook: false,
    includeBookSeries: false,
    includeVolume: false,
    includeNumOfVolumes: false,
    includePlaceOfPublication: false,
    includePublisher: false,
    includePublicationYear: false,
    includePageNumbers: false,
    includeRecommended: false,
    includeDescription: false,
    includeSagas: false,

    requireAuthorsEditorsTranslators: false,
    requireAuthorOrEditor: false,
    requireAuthors: false,
    requireEditors: false,
    requireTranslators: false,
    requireTitle: false,
    requireUrl: false,
    requireBookEditors: false,
    requireBook: false,
    requirePlaceOfPublication: false,
    requirePublisher: false,
    requirePublicationYear: false,
    requirePageNumbers: false,

    titleHasItalics: false,
  },

  //Journal article
  [PublicationType.JOURNAL_ARTICLE]: {
    includeAuthors: true,
    includeEditors: true,
    includeTranslators: true,
    includeTitle: true,
    includeUrl: false,
    includeBookEditors: false,
    includeBook: true,
    includeBookSeries: false,
    includeVolume: true,
    includeNumOfVolumes: false,
    includePlaceOfPublication: false,
    includePublisher: false,
    includePublicationYear: true,
    includePageNumbers: true,
    includeRecommended: true,
    includeDescription: true,
    includeSagas: true,

    requireAuthorsEditorsTranslators: true,
    requireAuthorOrEditor: false,
    requireAuthors: false,
    requireEditors: false,
    requireTranslators: false,
    requireTitle: true,
    requireUrl: false,
    requireBookEditors: false,
    requireBook: true,
    requirePlaceOfPublication: false,
    requirePublisher: false,
    requirePublicationYear: true,
    requirePageNumbers: true,

    titleHasItalics: true,
  },

  //Book chapter
  [PublicationType.BOOK_CHAPTER]: {
    includeAuthors: true,
    includeEditors: true,
    includeTranslators: true,
    includeTitle: true,
    includeUrl: false,
    includeBookEditors: true,
    includeBook: true,
    includeBookSeries: true,
    includeVolume: true,
    includeNumOfVolumes: false,
    includePlaceOfPublication: true,
    includePublisher: true,
    includePublicationYear: true,
    includePageNumbers: true,
    includeRecommended: true,
    includeDescription: true,
    includeSagas: true,

    requireAuthorsEditorsTranslators: true,
    requireAuthorOrEditor: false,
    requireAuthors: false,
    requireEditors: false,
    requireTranslators: false,
    requireTitle: true,
    requireUrl: false,
    requireBookEditors: true,
    requireBook: true,
    requirePlaceOfPublication: true,
    requirePublisher: true,
    requirePublicationYear: true,
    requirePageNumbers: true,

    titleHasItalics: true,
  },

  //Edition
  [PublicationType.EDITION]: {
    includeAuthors: false,
    includeEditors: true,
    includeTranslators: false,
    includeTitle: true,
    includeUrl: false,
    includeBookEditors: false,
    includeBook: false,
    includeBookSeries: true,
    includeVolume: true,
    includeNumOfVolumes: true,
    includePlaceOfPublication: true,
    includePublisher: true,
    includePublicationYear: true,
    includePageNumbers: false,
    includeRecommended: true,
    includeDescription: true,
    includeSagas: true,

    requireAuthorsEditorsTranslators: false,
    requireAuthorOrEditor: false,
    requireAuthors: false,
    requireEditors: true,
    requireTranslators: false,
    requireTitle: true,
    requireUrl: false,
    requireBookEditors: false,
    requireBook: false,
    requirePlaceOfPublication: true,
    requirePublisher: true,
    requirePublicationYear: true,
    requirePageNumbers: false,

    titleHasItalics: false,
  },

  //Translation
  [PublicationType.TRANSLATION]: {
    includeAuthors: false,
    includeEditors: true,
    includeTranslators: true,
    includeTitle: true,
    includeUrl: false,
    includeBookEditors: false,
    includeBook: false,
    includeBookSeries: true,
    includeVolume: true,
    includeNumOfVolumes: true,
    includePlaceOfPublication: true,
    includePublisher: true,
    includePublicationYear: true,
    includePageNumbers: false,
    includeRecommended: true,
    includeDescription: true,
    includeSagas: true,

    requireAuthorsEditorsTranslators: false,
    requireAuthorOrEditor: false,
    requireAuthors: false,
    requireEditors: false,
    requireTranslators: true,
    requireTitle: true,
    requireUrl: false,
    requireBookEditors: false,
    requireBook: false,
    requirePlaceOfPublication: true,
    requirePublisher: true,
    requirePublicationYear: true,
    requirePageNumbers: false,

    titleHasItalics: false,
  },

  //Monograph
  [PublicationType.MONOGRAPH]: {
    includeAuthors: true,
    includeEditors: false,
    includeTranslators: false,
    includeTitle: true,
    includeUrl: false,
    includeBookEditors: false,
    includeBook: false,
    includeBookSeries: true,
    includeVolume: true,
    includeNumOfVolumes: true,
    includePlaceOfPublication: true,
    includePublisher: true,
    includePublicationYear: true,
    includePageNumbers: false,
    includeRecommended: true,
    includeDescription: true,
    includeSagas: true,

    requireAuthorsEditorsTranslators: false,
    requireAuthorOrEditor: false,
    requireAuthors: true,
    requireEditors: false,
    requireTranslators: false,
    requireTitle: true,
    requireUrl: false,
    requireBookEditors: false,
    requireBook: false,
    requirePlaceOfPublication: true,
    requirePublisher: true,
    requirePublicationYear: true,
    requirePageNumbers: false,

    titleHasItalics: false,
  },

  //Edited collection
  [PublicationType.EDITED_COLLECTION]: {
    includeAuthors: false,
    includeEditors: true,
    includeTranslators: false,
    includeTitle: true,
    includeUrl: false,
    includeBookEditors: false,
    includeBook: false,
    includeBookSeries: true,
    includeVolume: true,
    includeNumOfVolumes: false,
    includePlaceOfPublication: true,
    includePublisher: true,
    includePublicationYear: true,
    includePageNumbers: false,
    includeRecommended: true,
    includeDescription: true,
    includeSagas: true,

    requireAuthorsEditorsTranslators: false,
    requireAuthorOrEditor: false,
    requireAuthors: false,
    requireEditors: true,
    requireTranslators: false,
    requireTitle: true,
    requireUrl: false,
    requireBookEditors: false,
    requireBook: false,
    requirePlaceOfPublication: true,
    requirePublisher: true,
    requirePublicationYear: true,
    requirePageNumbers: false,

    titleHasItalics: false,
  },

  //Thesis
  [PublicationType.THESIS]: {
    includeAuthors: true,
    includeEditors: true,
    includeTranslators: false,
    includeTitle: true,
    includeUrl: false,
    includeBookEditors: false,
    includeBook: false,
    includeBookSeries: false,
    includeVolume: false,
    includeNumOfVolumes: false,
    includePlaceOfPublication: false,
    includePublisher: true,
    includePublicationYear: true,
    includePageNumbers: false,
    includeRecommended: true,
    includeDescription: true,
    includeSagas: true,

    requireAuthorsEditorsTranslators: false,
    requireAuthorOrEditor: true,
    requireAuthors: false,
    requireEditors: false,
    requireTranslators: false,
    requireTitle: true,
    requireUrl: false,
    requireBookEditors: false,
    requireBook: false,
    requirePlaceOfPublication: false,
    requirePublisher: true,
    requirePublicationYear: true,
    requirePageNumbers: false,

    titleHasItalics: true,
  },

  //Website
  [PublicationType.WEBSITE]: {
    includeAuthors: true,
    includeEditors: false,
    includeTranslators: false,
    includeTitle: true,
    includeUrl: true,
    includeBookEditors: false,
    includeBook: true,
    includeBookSeries: false,
    includeVolume: false,
    includeNumOfVolumes: false,
    includePlaceOfPublication: false,
    includePublisher: false,
    includePublicationYear: true,
    includePageNumbers: false,
    includeRecommended: true,
    includeDescription: true,
    includeSagas: true,

    requireAuthorsEditorsTranslators: false,
    requireAuthorOrEditor: false,
    requireAuthors: false,
    requireEditors: false,
    requireTranslators: false,
    requireTitle: true,
    requireUrl: true,
    requireBookEditors: false,
    requireBook: false,
    requirePlaceOfPublication: false,
    requirePublisher: false,
    requirePublicationYear: false,
    requirePageNumbers: false,

    titleHasItalics: true,
  },

  //Other
  [PublicationType.OTHER]: {
    includeAuthors: true,
    includeEditors: true,
    includeTranslators: true,
    includeTitle: true,
    includeUrl: true,
    includeBookEditors: true,
    includeBook: true,
    includeBookSeries: true,
    includeVolume: true,
    includeNumOfVolumes: true,
    includePlaceOfPublication: true,
    includePublisher: true,
    includePublicationYear: true,
    includePageNumbers: true,
    includeRecommended: true,
    includeDescription: true,
    includeSagas: true,

    requireAuthorsEditorsTranslators: false,
    requireAuthorOrEditor: false,
    requireAuthors: false,
    requireEditors: false,
    requireTranslators: false,
    requireTitle: true,
    requireUrl: false,
    requireBookEditors: false,
    requireBook: false,
    requirePlaceOfPublication: false,
    requirePublisher: false,
    requirePublicationYear: false,
    requirePageNumbers: false,

    titleHasItalics: true,
  },
};
