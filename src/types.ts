export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type Case = { name: string; input: Json };
export type Outcome = { success: true; value: Json } | { success: false; errors: Json };
export type Validator = {
  name: string;
  validateBatch(inputs: Json[]): Promise<Outcome[]>;
};
export type CompareOptions = { cases: Case[]; left: Validator; right: Validator };
export type Finding = {
  caseName: string;
  input: Json;
  kind: 'acceptance' | 'output';
  left: Outcome;
  right: Outcome;
};
export type Report = {
  formatVersion: 1;
  validators: { left: string; right: string };
  total: number;
  agreements: number;
  findings: Finding[];
};
