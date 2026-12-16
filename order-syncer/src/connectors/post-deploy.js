import 'dotenv/config';

import { createApiRoot } from '../clients/create.client.js';
import { createChangedOrderSubscription, createCustomTypes } from './action.js';
import { CTP_ORDER_CHANGE_SUBSCRIPTION_KEY } from '../constants/connectors.constants.js';
const CONNECT_GCP_TOPIC_NAME_KEY = 'CONNECT_GCP_TOPIC_NAME';
const CONNECT_GCP_PROJECT_ID_KEY = 'CONNECT_GCP_PROJECT_ID';

/**
 * Post-deployment function that creates the commercetools extension and custom types.
 * This function is called after the Order Syncer is deployed to ensure proper setup and configuration.
 * 
 * @param {Map} properties - Map containing environment variables and configuration properties
 */
async function postDeploy(properties) {
  const topicName = properties.get(CONNECT_GCP_TOPIC_NAME_KEY);
  const projectId = properties.get(CONNECT_GCP_PROJECT_ID_KEY);

  const apiRoot = createApiRoot();
  // This syncer only knows how to subscribe via Google Cloud Pub/Sub. On AWS-hosted
  // Connect regions there is no GCP topic, so skip the subscription (the syncer stays
  // inert) instead of failing the whole deployment. The tax calculator is unaffected.
  if (topicName && projectId) {
    await createChangedOrderSubscription(
      apiRoot,
      topicName,
      projectId,
      CTP_ORDER_CHANGE_SUBSCRIPTION_KEY
    );
  } else {
    process.stdout.write(
      'No GCP Pub/Sub topic available (non-GCP region); skipping order subscription.\n'
    );
  }
  await createCustomTypes(apiRoot);
}

/**
 * Main entry point for post-deploy script
 * Executes postDeploy and handles errors by writing to stderr and setting exit code
 */
async function run() {
  try {
    const properties = new Map(Object.entries(process.env));
    await postDeploy(properties);
  } catch (error) {
    process.stderr.write(`Post-deploy failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}

run();
