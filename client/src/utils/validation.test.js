import { describe, it, expect } from 'vitest';
import {
  getPasswordStrength,
  validateEmail,
  validateName,
  validatePassword,
} from './validation.js';

describe('validateEmail', () => {
  it('accepts normal addresses', () => {
    expect(validateEmail('ali.khan+tasks@gmail.com')).toBe('');
  });
  it('rejects bad formats', () => {
    for (const bad of ['', 'ali', 'ali@', 'ali@gmail', '@gmail.com', 'a..b@gmail.com', 'ali@gmail.c']) {
      expect(validateEmail(bad)).not.toBe('');
    }
  });
  it('only enforces the allowed domain when asked to (register, not login)', () => {
    expect(validateEmail('ali@yahoo.com')).toBe('');
    expect(validateEmail('ali@yahoo.com', { enforceDomain: true })).toMatch(/@gmail\.com/);
    expect(validateEmail('ALI@Gmail.com', { enforceDomain: true })).toBe('');
  });
});

describe('validatePassword', () => {
  it('accepts a strong password (spaces are allowed)', () => {
    expect(validatePassword('Test@12345')).toBe('');
    expect(validatePassword('Correct Horse 9!')).toBe('');
  });
  it('reports each missing rule', () => {
    expect(validatePassword('')).toMatch(/required/);
    expect(validatePassword('Ab1!')).toMatch(/8 characters/);
    expect(validatePassword('alllowercase1!')).toMatch(/uppercase/);
    expect(validatePassword('ALLUPPERCASE1!')).toMatch(/lowercase/);
    expect(validatePassword('NoNumbers!!')).toMatch(/number/);
    expect(validatePassword('NoSpecial123')).toMatch(/special/);
  });
  it('rejects passwords longer than 72 bytes (bcrypt limit)', () => {
    expect(validatePassword(`Aa1!${'x'.repeat(80)}`)).toMatch(/too long/);
  });
});

describe('getPasswordStrength', () => {
  it('grows with quality', () => {
    expect(getPasswordStrength('').score).toBe(0);
    expect(getPasswordStrength('abc').label).toBe('Weak');
    expect(getPasswordStrength('abcdefgh1').label).toBe('Fair');
    expect(getPasswordStrength('Test@12345').label).toBe('Good');
    expect(getPasswordStrength('Test@12345678').label).toBe('Strong');
  });
});

describe('validateName', () => {
  it('requires 2-50 characters', () => {
    expect(validateName(' A ')).toMatch(/at least 2/);
    expect(validateName('Ali Khan')).toBe('');
    expect(validateName('x'.repeat(51))).toMatch(/50/);
  });
});