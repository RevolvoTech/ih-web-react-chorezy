import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canAct } from '../src/admin/staff-access.ts';

const password = {id:'fixture',email:'fixture@example.invalid',capabilities:['support.write'],permissionsConfigured:true,mfaEnrolled:false,assuranceLevel:'aal1'};
test('only backend-confirmed network admission enables a password session action',()=>{
  assert.equal(canAct(password,'support.write',true),false);
  assert.equal(canAct({...password,stepUpVerified:true},'support.write',true),true);
  assert.equal(canAct({...password,stepUpVerified:true},'finance.read',true),false);
  assert.equal(canAct(null,'support.write',true),false);
});
test('an explicit backend refusal wins over an MFA claim; older MFA responses remain compatible',()=>{
  const mfa={...password,assuranceLevel:'aal2'};
  assert.equal(canAct(mfa,'support.write',true),true);
  assert.equal(canAct({...mfa,stepUpVerified:false},'support.write',true),false);
  assert.equal(canAct(password,'support.write'),true);
});
