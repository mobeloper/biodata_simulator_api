"use client";
import * as React from "react";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

/** Interactive primitives for the style guide. Kept in one client file so /design itself stays a server page. */
export function ControlsDemo() {
  const [sel, setSel] = React.useState("afib");
  const [val, setVal] = React.useState([40]);
  const [on, setOn] = React.useState(true);
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Field id="d-select" label="Select"><Select id="d-select" value={sel} onValueChange={setSel} options={[{ value: "healthy" }, { value: "afib", label: "Atrial fibrillation" }, { value: "sleep_apnea", label: "Sleep apnea" }]} /></Field>
      <Field id="d-input" label="Input" hint="With a hint below"><Input id="d-input" placeholder="Default" defaultValue="42" /></Field>
      <Field id="d-slider" label={`Slider: ${val[0]}`}><Slider id="d-slider" min={0} max={100} value={val} onValueChange={setVal} aria-label="Demo slider" /></Field>
      <div className="flex items-center gap-3"><Switch id="d-switch" checked={on} onCheckedChange={setOn} aria-label="Demo switch" /><label htmlFor="d-switch" className="text-sm">Switch is {on ? "on" : "off"}</label></div>
      <Tabs defaultValue="a" className="sm:col-span-2">
        <TabsList aria-label="Demo tabs"><TabsTrigger value="a">Chart</TabsTrigger><TabsTrigger value="b">Data</TabsTrigger><TabsTrigger value="c">API</TabsTrigger></TabsList>
        <TabsContent value="a">Tab content A</TabsContent><TabsContent value="b">Tab content B</TabsContent><TabsContent value="c">Tab content C</TabsContent>
      </Tabs>
      <Tooltip content="Tooltips explain without cluttering"><Button variant="outline">Hover or focus me</Button></Tooltip>
    </div>
  );
}
