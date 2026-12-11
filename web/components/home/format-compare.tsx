"use client";
import * as React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CodeBlock } from "@/components/ui/code-block";
import { generate, toFhir, toHl7 } from "@/lib/engine";
import { prettyJson, truncateDeep, truncateLines } from "@/lib/format";

/** One seed, three formats: the same patient and signal as plain JSON, a FHIR R4 Bundle and an HL7 v2 message. */
export function FormatCompare() {
  const params = { seed: 7, age: 62, sex: "male", condition: "afib", durationSec: 2, fs: 50 };
  const out = React.useMemo(() => {
    const { result, patient } = generate("ecg", params);
    return {
      json: prettyJson(truncateDeep({ patient: { id: patient?.id, demographics: patient?.demographics, conditions: patient?.conditions, vitals: { heartRate: patient?.vitals.heartRate, spo2: patient?.vitals.spo2 } }, ecg: result }, 8, 120)),
      fhir: prettyJson(truncateDeep(toFhir("ecg", params), 6, 90)),
      hl7: truncateLines(toHl7("ecg", params), 130),
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Tabs defaultValue="json">
      <TabsList aria-label="Format">
        <TabsTrigger value="json">JSON</TabsTrigger>
        <TabsTrigger value="fhir">FHIR R4</TabsTrigger>
        <TabsTrigger value="hl7">HL7 v2</TabsTrigger>
      </TabsList>
      <TabsContent value="json"><CodeBlock language="json" code={out.json} maxHeight={380} /></TabsContent>
      <TabsContent value="fhir"><CodeBlock language="fhir+json" code={out.fhir} maxHeight={380} /></TabsContent>
      <TabsContent value="hl7"><CodeBlock language="hl7v2" code={out.hl7} maxHeight={380} /></TabsContent>
    </Tabs>
  );
}
