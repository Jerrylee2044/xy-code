import { say } from '@xy-code/testkit/model';

import { expect, selfTest } from '../support/scenario';

const NO_SIGN_IN_WITH_A_MODEL_OVER_ACP = 'An ACP editor signs in only after xycode acp answers session/new with authRequired, and with a model configured it never does.';

selfTest('signIn', {
  positive: {
    'signs a new install in, and the product chats with the model the account offers': {
      xyCodeAccount: 'only',
      run: async ({ product, model, xycode }) => {
        model.script(say('Signed in and ready.'));
        await product.signIn();
        await product.send('Are you there?');
        await product.waitIdle();
        await product.expectReply('Signed in and ready.');
        expect(xycode.signIns().map((signIn) => signIn.state)).toEqual(['signed-in']);
        expect(model.requests('main').map((request) => request.view.model)).toEqual([xycode.modelName]);
      },
    },
    'signs in while another model is configured, and the conversation goes on': {
      xyCodeAccount: true,
      except: { acp: NO_SIGN_IN_WITH_A_MODEL_OVER_ACP },
      run: async ({ product, model, xycode }) => {
        model.script(say('Before signing in.'), say('After signing in.'));
        await product.send('Say something first.');
        await product.waitIdle();
        await product.expectReply('Before signing in.');
        await product.signIn();
        expect(xycode.requests('device-authorization')).toHaveLength(1);
        expect(xycode.signIns().map((signIn) => signIn.state)).toEqual(['signed-in']);
        await product.send('Are you still there?');
        await product.waitIdle();
        await product.expectReply('After signing in.');
        expect(model.requests('main')).toHaveLength(2);
      },
    },
    'signs in again after the user signed out, and the conversation goes on': {
      xyCodeAccount: 'only',
      except: {
        acp: 'Product gap: after logout and a sign-in from the terminal, xycode acp keeps answering the session the editor already had with "Model … is not configured in config.toml"; only a new session picks up the account again.',
      },
      run: async ({ product, model, xycode }) => {
        model.script(say('Back again.'));
        await product.signIn();
        await product.signOut();
        await product.signIn();
        await product.send('Hello after signing in again.');
        await product.waitIdle();
        await product.expectReply('Back again.');
        expect(xycode.signIns().map((signIn) => signIn.state)).toEqual(['signed-in', 'signed-in']);
        expect(xycode.requests('model').at(-1)?.accessToken).toBe(xycode.accessToken);
      },
    },
  },
  negative: {
    'fails when the scenario gave the product no account to sign in to': {
      run: async ({ product, model }) => {
        model.script(say('Still on the configured model.'));
        await expect(product.signIn()).rejects.toThrow('xyCodeAccount option');
        await product.send('Hello.');
        await product.waitIdle();
        await product.expectReply('Still on the configured model.');
      },
    },
    'fails when the user declines the sign-in in the browser, and signs in on the next try': {
      xyCodeAccount: 'only',
      run: async ({ product, model, xycode }) => {
        model.script(say('Signed in on the second try.'));
        xycode.declineNextSignIn();
        await expect(product.signIn()).rejects.toThrow('did not finish');
        await product.signIn();
        await product.send('Hello.');
        await product.waitIdle();
        await product.expectReply('Signed in on the second try.');
        expect(xycode.signIns().map((signIn) => signIn.state)).toEqual(['denied', 'signed-in']);
      },
    },
    'fails when someone is signed in already': {
      xyCodeAccount: 'only',
      run: async ({ product, model, xycode }) => {
        model.script(say('Signed in once.'));
        await product.signIn();
        await expect(product.signIn()).rejects.toThrow('signed in already');
        expect(xycode.requests('device-authorization')).toHaveLength(1);
        await product.send('Hello.');
        await product.waitIdle();
        await product.expectReply('Signed in once.');
        expect(xycode.signIns()).toHaveLength(1);
      },
    },
  },
});
