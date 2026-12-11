import ca.uhn.hl7v2.DefaultHapiContext;
import ca.uhn.hl7v2.HapiContext;
import ca.uhn.hl7v2.model.Message;
import ca.uhn.hl7v2.parser.PipeParser;
import ca.uhn.hl7v2.util.Terser;
import ca.uhn.hl7v2.validation.impl.ValidationContextFactory;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;

/**
 * Parses every *.hl7 file in a directory with HAPI and checks it against the HL7 v2.5.1 model.
 *
 * Usage:  Hl7Validate <dir>                  every file must be valid            (exit 1 if any is not)
 *         Hl7Validate --expect-invalid <dir> every file must be REJECTED         (negative controls; exit 1 if any is accepted)
 *
 * Checks per message: HAPI parse with its default validation rules (data type formats such as TS, DT, NM, SI;
 * required MSH fields), message structure (MSH-9 vs the HAPI model class), version 2.5.1, processing id T (test),
 * and that the message re-encodes and converts to XML (which walks the whole structure).
 */
public class Hl7Validate {
  public static void main(String[] args) throws Exception {
    boolean expectInvalid = args.length > 1 && args[0].equals("--expect-invalid");
    Path dir = Path.of(args[args.length - 1]);

    HapiContext ctx = new DefaultHapiContext();
    ctx.setValidationContext(ValidationContextFactory.defaultValidation());
    PipeParser parser = ctx.getPipeParser();

    List<Path> files;
    try (Stream<Path> s = Files.list(dir)) { files = s.filter(p -> p.toString().endsWith(".hl7")).sorted().toList(); }
    if (files.isEmpty()) { System.err.println("no .hl7 files in " + dir); System.exit(2); }

    int accepted = 0, rejected = 0;
    for (Path f : files) {
      List<String> problems = check(parser, ctx, f);
      if (problems.isEmpty()) { accepted++; if (!expectInvalid) System.out.println("OK       " + f.getFileName()); }
      else {
        rejected++;
        System.out.println((expectInvalid ? "REJECTED (expected) " : "INVALID  ") + f.getFileName());
        for (String p : problems) System.out.println("         - " + p);
      }
    }
    System.out.printf("%n%d file(s): %d accepted, %d rejected%n", files.size(), accepted, rejected);
    if (expectInvalid) {
      if (accepted > 0) { System.out.println("FAIL: the validator accepted known-invalid input, so it cannot be trusted"); System.exit(1); }
    } else if (rejected > 0) System.exit(1);
  }

  static List<String> check(PipeParser parser, HapiContext ctx, Path file) throws IOException {
    List<String> problems = new ArrayList<>();
    String text = Files.readString(file, StandardCharsets.UTF_8);
    if (text.contains("\n")) problems.add("segments must be separated by CR only, found LF");
    Message msg;
    try {
      msg = parser.parse(text);
    } catch (Exception e) {
      problems.add("parse/validation failed: " + firstLine(e));
      return problems;
    }
    try {
      Terser t = new Terser(msg);
      String version = t.get("/MSH-12");
      if (!"2.5.1".equals(version)) problems.add("MSH-12 should be 2.5.1 but is " + version);
      if (!"T".equals(t.get("/MSH-11"))) problems.add("MSH-11 (processing id) should be T for synthetic test data");
      String structure = t.get("/MSH-9-3");
      if (structure != null && !structure.isEmpty() && !structure.equals(msg.getName())) {
        problems.add("MSH-9-3 is " + structure + " but HAPI parsed " + msg.getName());
      }
      if (t.get("/MSH-10") == null || t.get("/MSH-10").isEmpty()) problems.add("MSH-10 (control id) is empty");
      msg.encode();
      ctx.getXMLParser().encode(msg);
    } catch (Exception e) {
      problems.add("structure check failed: " + firstLine(e));
    }
    return problems;
  }

  static String firstLine(Throwable e) {
    String m = e.getMessage();
    return e.getClass().getSimpleName() + (m == null ? "" : ": " + m.lines().findFirst().orElse(""));
  }
}
