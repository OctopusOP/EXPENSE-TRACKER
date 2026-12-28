import { test } from 'node:test';
import assert from 'node:assert/strict';
import { balances } from '../src/utils/accounts.ts';

const start = { Cash: 100, UPI: 200 };
const entry = (type, paymentMethod, amount = 10) => ({ title: 'Sam', type, paymentMethod, amount });

test('transfers move funds in both directions without changing total', () => {
  const cash = entry('transfer', 'Cash');
  const upi = entry('transfer', 'UPI');
  assert.equal(balances([cash], start).Cash, 90);
  assert.equal(balances([cash], start).UPI, 210);
  assert.deepEqual(balances([cash, upi], start), balances([], start));
});

test('loan repayments restore funds across methods and clear the person’s balance', () => {
  const rows = [entry('lent', 'Cash'), entry('repaid', 'UPI', 4.2)];
  assert.deepEqual(balances(rows, start).loans, [['sam', 580]]);
  rows.push({...entry('repaid','UPI',5.8), title:'SAM'});
  assert.deepEqual(balances(rows, start), { Cash:90, UPI:210, other:0, total:300, loans:[] });
});

test('other payment methods affect only the overall balance', () => {
  const rows = [entry('expense','Card'), entry('income','UPI'), entry('expense','Cash',0.75)];
  assert.deepEqual(balances(rows,start), { Cash:99.25, UPI:210, other:-10, total:299.25, loans:[] });
});
