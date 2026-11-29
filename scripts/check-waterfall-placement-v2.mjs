import assert from 'node:assert/strict';
import {Group} from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {createGardenCommons} from '../src/model.js';
import {resolveRoomFrames} from '../src/plan/rooms.js';
import {prepareV2LoungeFalls} from '../src/v2/lounge-falls-fit.js';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {createLoungeFalls,prepareLoungeFalls} from '../src/walk/lounge-falls.js';
import {assertWaterfallPlacement} from './lounge-falls-placement.mjs';

installWalkCanvas(createCanvas);
const root=new Group(),ship={root,inside:root};
root.add(createGardenCommons(1).root);resolveRoomFrames(root);prepareLoungeFalls(ship);
const feature=prepareV2LoungeFalls(ship,()=>createLoungeFalls(ship));assert(feature,'No waterfall pond');
console.log('Waterfall placement PASS',assertWaterfallPlacement(feature));
