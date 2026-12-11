
import ranges from "../utils/constants.js"
import generate from "../utils/generate.js";

import body from "../healthdata/body.js";
import activity from "../healthdata/activity.js";
import userInfo from "../healthdata/user.js";
import nutrition from "../healthdata/nutrition.js";
import sleep from "../healthdata/sleep.js";
import biometrics from "../healthdata/biometrics.js";


import { Metriport } from "@metriport/api";
// Optional Metriport proxy: only enabled when a real METRIPORT_API_KEY is set (see .env.sample)
const hasMetriportKey = process.env.METRIPORT_API_KEY
    && process.env.METRIPORT_API_KEY !== "your-metriport-api-key-here";
const metriportClient = hasMetriportKey
    ? new Metriport(
        process.env.METRIPORT_API_KEY,
        process.env.METRIPORT_API_URL || "https://api.sandbox.metriport.com"
    )
    : null;


//const ranges=require('../constants');

// const { body } = require("../healthdata/body");
// const { activity } = require("../healthdata/activity");
// const { userInfo } = require("../healthdata/user");
// const { nutrition } = require("../healthdata/nutrition");
// const { sleep } = require("../healthdata/sleep");
// const { biometrics } = require("../healthdata/biometrics");



//exports.all = (req, res) => {
export function allDummy(req, res){
    try{
        const data={
            userInfo,
            summary: {
                metadata: {
                    "date": new Date().toISOString(),
                },
                heartBeat:generate(ranges.heartBeatMin,ranges.heartBeatMax),
                steps:generate(ranges.stepsWalkedMin,ranges.stepsWalkedMax),
                glucose:generate(ranges.glucoseLevelMin,ranges.glucoseLevelMax),
                bp:generate(ranges.bpMin,ranges.bpMax),
                oxygen:generate(ranges.oxygenSaturationMin,ranges.oxygenSaturationMax),
                sleep:generate(ranges.sleepDurationMin,ranges.sleepDurationMax),
            },
            body,
            sleep,
            nutrition,
            biometrics,
            activity,
          }
          //res.status(200).send(data);
          res.status(200).json(data);


    }catch (error) {
        res
        .status(500)
        .send({message: "Wrong document or schema"});
    }
};


//exports.activity = (req, res) => {
//export function getActivity(req, res){
export async function getActivity(req, res){
    try{

        // //const appUserId = "test.user";
        // const appUserId = req.query.uid;
        
        // //const metriportUserId = "xxxxx";
        // const metriportUserId = await metriportClient.getMetriportUserId(appUserId);
        

        if (!metriportClient) {
            return res.status(503).send({message: "Metriport proxy disabled. Set METRIPORT_API_KEY."});
        }
        const metriportUserId = req.query.uid;
        console.log("checking for activity data from user: ",metriportUserId);

        let dateNow = new Date().toLocaleString('en-US', {
            timeZone: 'America/Los_Angeles'
        });
        dateNow = new Date(dateNow).toISOString();
        console.log(dateNow);
        dateNow = dateNow.substring(0, dateNow.indexOf("T"));
 
        await metriportClient.getActivityData(
            metriportUserId,
            dateNow
            ).then((data)=>{
                res.status(200).send({metriportData:data});
            });
    


    }catch (error) {
        if(!req.query.uid)
        {
            res
        .status(501)
        .send({message: "uid missing. Try something like... ?uid=test.user"});
        }else if(!req.query.uid == null)
        {
            res
        .status(501)
        .send({message: "uid cannot be empty. Try something like... ?uid=test.user"});
        }

        res
        .status(500)
        .send({message: "Wrong document or schema"});
    }
};

export async function getSleep(req, res){
    try{

        // //req.params.uid
        // //req.query.uid
        // //console.log("user: ",req.query.uid);

        // //const appUserId = "test.user";
        // const appUserId = req.query.uid;
        
        // //const metriportUserId = "xxxxxx";
        // const metriportUserId = await metriportClient.getMetriportUserId(appUserId);

        if (!metriportClient) {
            return res.status(503).send({message: "Metriport proxy disabled. Set METRIPORT_API_KEY."});
        }
        const metriportUserId = req.query.uid;

        console.log(metriportUserId);

        let dateNow = new Date().toLocaleString('en-US', {
            timeZone: 'America/Los_Angeles'
        });
        dateNow = new Date(dateNow).toISOString();
        console.log(dateNow);
        dateNow = dateNow.substring(0, dateNow.indexOf("T"));
 
        //const sleep = await metriportClient.getSleepData(
        await metriportClient.getSleepData(
        metriportUserId,
        dateNow
        ).then((sleep)=>{
            res.status(200).send(sleep);
        });

        //res.status(200).send(sleep);

    }catch (error) {

        if(!req.query.uid)
        {
            res
        .status(501)
        .send({message: "uid missing. Try something like... ?uid=test.user"});
        }else if(!req.query.uid == null)
        {
            res
        .status(501)
        .send({message: "uid cannot be empty. Try something like... ?uid=test.user"});
        }

        res
        .status(500)
        .send({message: "Wrong document or schema"});
    }
};


export async function receiveHealthDataFromMetriport(req, res){
    try{

        // const bodyContent = JSON.stringify(req.body);
        // const headerContent = JSON.stringify(req.headers);

        // res.status(200).send(`headerContent: ${headerContent} \n\n bodyContent: ${bodyContent}`);


        console.log(`Received from Metriport... BODY: ${JSON.stringify(req.body, undefined, 2)}`);

        //process.env.METRIPORT_WEBHOOKKEY

        if (req.body.ping) {
          console.log(`Sending 200 | OK + 'pong' body param`);
          return res.status(200).send({ pong: req.body.ping });
        }
        console.log(`Sending 200 | OK`);
        res.sendStatus(200);

    }catch (error) {

        if(!req.query.uid)
        {
            res
        .status(501)
        .send({message: "uid missing. Try something like... ?uid=test.user"});
        }else if(!req.query.uid == null)
        {
            res
        .status(501)
        .send({message: "uid cannot be empty. Try something like... ?uid=test.user"});
        }

        res
        .status(500)
        .send({message: "Wrong document or schema"});
    }
};


export async function authLogin(req,res){
    try{
        if (!metriportClient) {
            return res.status(503).send({message: "Metriport proxy disabled. Set METRIPORT_API_KEY."});
        }
        const appUserId = req.query.uid;
        const metriportUserId = await metriportClient.getMetriportUserId(appUserId);
        const response = await metriportClient.getConnectToken(metriportUserId);

        res.status(200).send(`MetriportUserId=${metriportUserId}\n\nSession Token (valid for 10min only): ${response}`);

    }catch(error){
        if(!req.query.uid)
        {
            res
        .status(501)
        .send({message: "uid missing. Try something like... ?uid=test.user"});
        }else if(!req.query.uid == null)
        {
            res
        .status(501)
        .send({message: "uid cannot be empty. Try something like... ?uid=test.user"});
        }

        res
        .status(500)
        .send({message: "Wrong document or schema"});
    }
}

export async function authUserInfo(req,res){
    try{
        if (!metriportClient) {
            return res.status(503).send({message: "Metriport proxy disabled. Set METRIPORT_API_KEY."});
        }
        const metriportUserId = req.query.uid;

        console.log(metriportUserId);

        let dateNow = new Date().toLocaleString('en-US', {
            timeZone: 'America/Los_Angeles'
        });
        dateNow = new Date(dateNow).toISOString();
        console.log(dateNow);
        dateNow = dateNow.substring(0, dateNow.indexOf("T"));
 
        await metriportClient.getUserData(
        metriportUserId,
        dateNow
        ).then((data)=>{
            res.status(200).send({userData: data});
        });
    }catch(error){
        if(!req.query.uid)
        {
            res
        .status(501)
        .send({message: "uid missing. Try something like... ?uid=test.user"});
        }else if(!req.query.uid == null)
        {
            res
        .status(501)
        .send({message: "uid cannot be empty. Try something like... ?uid=test.user"});
        }

        res
        .status(500)
        .send({message: "Wrong document or schema"});
    }
}

let healthAPI = {allDummy,getActivity,getSleep,receiveHealthDataFromMetriport,authLogin,authUserInfo}

export default healthAPI => {healthAPI};

// GET /v1/patients?seed=&age=&sex=&condition=&severity=
import { generatePatient } from "../engine/patient.js";
export function getPatient(req, res) {
    try {
        const { seed, age, sex, condition, severity } = req.query;
        res.status(200).json(generatePatient({
            seed: seed ?? Date.now(),
            age: age !== undefined ? Number(age) : undefined,
            sex, condition, severity,
        }));
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}

// Signals: GET /v1/signals/{ecg,ecg12,ppg,hrv,bp,cgm,resp,spo2,accel,steps,eeg}
// Common params: seed, durationSec, fs. ECG/PPG/HRV: hr, rhythm (sinus|bradycardia|tachycardia|afib|vtach|pvc|pac), noise, ectopicRate.
// ECG/PPG/HRV share beat times; resp/spo2 share apnea events. If age/sex/condition are given, hr/rhythm/rr/apneaIndex/
// baseline SpO2/condition-based CGM profile come from the generated patient unless overridden explicitly.
import { generateEcg } from "../engine/signals/ecg.js";
import { generateEcg12 } from "../engine/signals/ecg12.js";
import { generatePpg } from "../engine/signals/ppg.js";
import { generateHrv } from "../engine/signals/hrv.js";
import { generateCgm } from "../engine/signals/cgm.js";
import { generateResp } from "../engine/signals/resp.js";
import { generateSpo2 } from "../engine/signals/spo2.js";
import { generateAccel } from "../engine/signals/accel.js";
import { generateSteps } from "../engine/signals/steps.js";
import { generateEeg } from "../engine/signals/eeg.js";
import { generateBp } from "../engine/signals/bp.js";

const num = (v) => (v !== undefined ? Number(v) : undefined);
const clean = (o) => { Object.keys(o).forEach((k) => o[k] === undefined && delete o[k]); return o; };
const RATE_RHYTHMS = ["bradycardia", "tachycardia", "vtach", "afib"];

const signalHandler = (generator, kind) => (req, res) => {
    try {
        const q = req.query;
        const seed = q.seed ?? Date.now();
        let patient;
        if (q.age || q.sex || q.condition) {
            patient = generatePatient({ seed, age: num(q.age), sex: q.sex, condition: q.condition, severity: q.severity });
        }
        const rhythm = q.rhythm ?? patient?.traits.rhythm;
        const hr = num(q.hr) ?? (patient && !RATE_RHYTHMS.includes(q.rhythm) ? patient.vitals.heartRate.value : undefined);
        const common = { seed, fs: num(q.fs), durationSec: num(q.durationSec), noise: num(q.noise) };
        let opts;
        if (kind === "beats") opts = { ...common, hr, rhythm, ectopicRate: num(q.ectopicRate), lead: q.lead };
        else if (kind === "resp") opts = { ...common, rr: num(q.rr) ?? patient?.vitals.respiratoryRate.value, apneaIndex: num(q.apneaIndex) ?? patient?.traits.apneaIndex };
        else if (kind === "spo2") opts = { ...common, baseline: num(q.baseline) ?? (patient && Math.min(100, patient.vitals.spo2.value)), rr: num(q.rr), apneaIndex: num(q.apneaIndex) ?? patient?.traits.apneaIndex, dropoutRate: num(q.dropoutRate) };
        else if (kind === "bp") opts = { ...common, hr, rhythm, ectopicRate: num(q.ectopicRate), sbp: num(q.sbp) ?? patient?.vitals.systolic.value, dbp: num(q.dbp) ?? patient?.vitals.diastolic.value };
        else if (kind === "accel") opts = { ...common, activity: q.activity, age: num(q.age) };
        else if (kind === "steps") opts = { seed, days: num(q.days), age: num(q.age), activityLevel: q.activityLevel };
        else if (kind === "eeg") opts = { ...common, state: q.state, age: num(q.age) };
        else if (kind === "cgm") {
            const cond = q.cgmCondition ?? (["healthy", "prediabetes", "type1_diabetes", "type2_diabetes"].includes(q.condition) ? q.condition : undefined);
            opts = { seed, condition: cond, days: num(q.days), intervalMin: num(q.intervalMin), noise: num(q.noise), dropoutRate: num(q.dropoutRate), fastingMgdl: num(q.fastingMgdl) };
        }
        res.status(200).json(generator(clean(opts)));
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
export const getEcg = signalHandler(generateEcg, "beats");
export const getEcg12 = signalHandler(generateEcg12, "beats");
export const getPpg = signalHandler(generatePpg, "beats");
export const getHrv = signalHandler(generateHrv, "beats");
export const getCgm = signalHandler(generateCgm, "cgm");
export const getResp = signalHandler(generateResp, "resp");
export const getSpo2 = signalHandler(generateSpo2, "spo2");
export const getBp = signalHandler(generateBp, "bp");
export const getAccel = signalHandler(generateAccel, "accel");
export const getSteps = signalHandler(generateSteps, "steps");
export const getEeg = signalHandler(generateEeg, "eeg");
