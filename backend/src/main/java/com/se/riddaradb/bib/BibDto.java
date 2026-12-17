package com.se.riddaradb.bib;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.HashSet;
import java.util.Set;

public class BibDto {

    private Integer id;

    private BibEntity.PublicationType publicationType;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String authors;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String editors;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String translators;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String title;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String url;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String bookEditors;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String book;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String bookSeries;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String volume;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String numOfVolumes;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String placeOfPublication;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String publisher;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String publicationYear;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String pageNumbers;

    @NotNull
    private Boolean recommended;

    @NotNull
    @Size(max = 50000, message = "Field exceeds 50000 characters")
    private String description;

    private Set<Integer> sagaIds;

    protected BibDto(){
    }

    public BibDto(Integer id,
                  BibEntity.PublicationType publicationType,
                  String authors,
                  String editors,
                  String translators,
                  String title,
                  String url,
                  String bookEditors,
                  String book,
                  String bookSeries,
                  String volume,
                  String numOfVolumes,
                  String placeOfPublication,
                  String publisher,
                  String publicationYear,
                  String pageNumbers,
                  Boolean recommended,
                  String description) {
        this.id = id;
        this.publicationType = publicationType;
        this.authors = authors;
        this.title = title;
        this.url = url;
        this.editors = editors;
        this.translators = translators;
        this.bookEditors = bookEditors;
        this.book = book;
        this.bookSeries = bookSeries;
        this.volume = volume;
        this.numOfVolumes = numOfVolumes;
        this.placeOfPublication = placeOfPublication;
        this.publisher = publisher;
        this.publicationYear = publicationYear;
        this.pageNumbers = pageNumbers;
        this.recommended = recommended;
        this.description = description;
        sagaIds = new HashSet<>();
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public BibEntity.PublicationType getPublicationType() {
        return publicationType;
    }

    public void setPublicationType(BibEntity.PublicationType publicationType) {
        this.publicationType = publicationType;
    }

    public String getAuthors() {
        return authors;
    }

    public void setAuthors(String authors) {
        this.authors = authors;
    }

    public String getEditors() {
        return editors;
    }

    public void setEditors(String editors) {
        this.editors = editors;
    }

    public String getTranslators() {
        return translators;
    }

    public void setTranslators(String translators) {
        this.translators = translators;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getUrl() {
        return url;
    }

    public void setUrl(String url) {
        this.url = url;
    }

    public String getBookEditors() {
        return bookEditors;
    }

    public void setBookEditors(String bookEditors) {
        this.bookEditors = bookEditors;
    }

    public String getBook() {
        return book;
    }

    public void setBook(String book) {
        this.book = book;
    }

    public String getBookSeries() {
        return bookSeries;
    }

    public void setBookSeries(String bookSeries) {
        this.bookSeries = bookSeries;
    }

    public String getVolume() {
        return volume;
    }

    public void setVolume(String volume) {
        this.volume = volume;
    }

    public String getNumOfVolumes() {
        return numOfVolumes;
    }

    public void setNumOfVolumes(String numOfVolumes) {
        this.numOfVolumes = numOfVolumes;
    }

    public String getPlaceOfPublication() {
        return placeOfPublication;
    }

    public void setPlaceOfPublication(String placeOfPublication) {
        this.placeOfPublication = placeOfPublication;
    }

    public String getPublisher() {
        return publisher;
    }

    public void setPublisher(String publisher) {
        this.publisher = publisher;
    }

    public String getPublicationYear() {
        return publicationYear;
    }

    public void setPublicationYear(String publicationYear) {
        this.publicationYear = publicationYear;
    }

    public String getPageNumbers() {
        return pageNumbers;
    }

    public void setPageNumbers(String pageNumbers) {
        this.pageNumbers = pageNumbers;
    }

    public Boolean getRecommended() {
        return recommended;
    }

    public void setRecommended(Boolean recommended) {
        this.recommended = recommended;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Set<Integer> getSagaIds() {
        return sagaIds;
    }

    public void setSagaIds(Set<Integer> sagaIds) {
        this.sagaIds = sagaIds;
    }
}
