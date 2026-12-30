import express from "express";
import swaggerUi from "swagger-ui-dist";
import Router from "express-promise-router";

import { openapiJson, docsPage } from "../controllers/docs.controller.js";
import { cohorts } from "../controllers/cohort.controller.js";
import { exportPatients, exportSignals, exportInfo } from "../controllers/export.controller.js";
import { adt, oru } from "../controllers/hl7.controller.js";
import { metadata, generate, searchPatients, operationDefinition } from "../controllers/fhir.controller.js";
import {allDummy, authLogin, getActivity, getSleep, receiveHealthDataFromMetriport, authUserInfo, getPatient, getEcg, getEcg12, getPpg, getHrv, getCgm, getResp, getSpirometry, getSpo2, getBp, getAccel, getSteps, getEeg} from "../controllers/health.controller.js"

const router = Router();

export default app => {

    router.get("/healthz",(req, res) => res.json({ status: "ok" }));
    router.get("/openapi.json",openapiJson);
    router.get("/docs",docsPage);
    app.use("/docs/assets", express.static(swaggerUi.getAbsoluteFSPath()));
    router.post("/v1/cohorts",cohorts);
    router.get("/v1/cohorts",cohorts);
    router.get("/v1/export",exportInfo);
    router.get("/v1/export/patients",exportPatients);
    router.post("/v1/export/patients",exportPatients);
    router.get("/v1/export/signals/:name",exportSignals);
    router.post("/v1/export/signals/:name",exportSignals);
    router.get("/hl7/adt",adt);
    router.post("/hl7/adt",adt);
    router.get("/hl7/oru",oru);
    router.post("/hl7/oru",oru);
    router.get("/fhir/metadata",metadata);
    router.get("/fhir/OperationDefinition/generate",operationDefinition);
    router.get("/fhir/\\$generate",generate);
    router.post("/fhir/\\$generate",generate);
    router.get("/fhir/Patient",searchPatients);
    router.get("/v1/patients",getPatient);
    router.get("/v1/signals/ecg",getEcg);
    router.get("/v1/signals/ppg",getPpg);
    router.get("/v1/signals/hrv",getHrv);
    router.get("/v1/signals/ecg12",getEcg12);
    router.get("/v1/signals/cgm",getCgm);
    router.get("/v1/signals/resp",getResp);
    router.get("/v1/signals/spirometry",getSpirometry);
    router.get("/v1/signals/spo2",getSpo2);
    router.get("/v1/signals/bp",getBp);
    router.get("/v1/signals/accel",getAccel);
    router.get("/v1/signals/steps",getSteps);
    router.get("/v1/signals/eeg",getEeg);
    router.get("/auth/login/v1",authLogin);
    router.get("/auth/userInfo/v1",authUserInfo);
    
    router.get("/health/mock/v1",allDummy);
    router.get("/health/activity/v1",getActivity);
    router.get("/health/sleep/v1",getSleep);
    
    router.post("/health/metriport/v1", receiveHealthDataFromMetriport);

    // //API root path
    // app.use("/api", router);
    app.use("", router);

};
