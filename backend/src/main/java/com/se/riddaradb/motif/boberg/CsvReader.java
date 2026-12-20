package com.se.riddaradb.motif.boberg;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

public class CsvReader {

    public List<BobergMotif> readCsv(InputStream inputStream) throws IOException {
        List<BobergMotif> rows = new ArrayList<>();

        try (
                Reader reader = new BufferedReader(new InputStreamReader(inputStream, StandardCharsets.UTF_8));
                CSVParser parser = CSVFormat.DEFAULT.builder()
                        .setHeader()
                        .setSkipHeaderRecord(true)
                        .get()
                        .parse(reader);
        )
        {
            for (CSVRecord record : parser){
                BobergMotif row = new BobergMotif(
                        record.get("motifCode"),
                        record.get("motifName"),
                        record.get("description"),
                        record.get("parentCode")
                );

                rows.add(row);
            }
        }

        return rows;
    }
}
