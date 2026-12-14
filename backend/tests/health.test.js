import test from 'node:test';import assert from 'node:assert/strict';import {createApp} from '../src/app.js';import request from 'supertest';
const app=createApp({clientOrigin:'http://localhost:3000',accessSecret:'test-secret-that-is-long-enough-for-unit-tests-123',accessTtl:'15m'});
test('health endpoint responds without a database connection',async()=>{const response=await request(app).get('/api/v1/health');assert.equal(response.status,200);assert.equal(response.body.status,'ok');});
test('unknown route returns JSON 404',async()=>{const response=await request(app).get('/missing');assert.equal(response.status,404);assert.equal(response.body.error,'Route not found');});
