import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAssistantReply } from '../src/features/assistant.js';

test('assistant provides different responses for distinct questions', () => {
  const report = buildAssistantReply('Need an ambulance near Gachibowli for 2 people');
  const tracking = buildAssistantReply('How do I track my request status?');
  assert.notEqual(report, tracking);
  assert.match(report, /ambulance/);
  assert.match(report, /possible location: Gachibowli;/);
  assert.match(report, /2/);
  assert.match(tracking, /Emergency requests/);
});

test('assistant declines medical diagnosis and gives a safe direction', () => {
  const reply = buildAssistantReply('What medicine should I take for this injury?');
  assert.match(reply, /cannot diagnose/i);
  assert.match(reply, /emergency services/i);
});

test('assistant responds in the selected supported language', () => {
  assert.match(buildAssistantReply('Find a nearby hospital', 'Hindi'), /मैंने/);
  assert.match(buildAssistantReply('Find a nearby hospital', 'Telugu'), /గుర్తించాను/);
});

test('assistant recognizes blood inventory questions rather than treating them as reports', () => {
  const reply = buildAssistantReply('How many O negative blood units are available?');
  assert.match(reply, /Blood coordination/);
  assert.match(reply, /demonstration data/);
});

test('assistant directs demand questions to the matching analysis view', () => {
  const reply = buildAssistantReply('Show me emergency trends and demand by location');
  assert.match(reply, /Demand analysis/);
  assert.match(reply, /location/);
  assert.match(reply, /not live forecasts/);
});
