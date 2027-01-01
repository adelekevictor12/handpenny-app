/** Addresses of things outside this app, in one place. */
export const GITHUB = "https://github.com/adelekevictor12";
export const DOCS = `${import.meta.env.BASE_URL}docs/`;
export const FILM = `${import.meta.env.BASE_URL}demo.mp4`;
export const EXPLORER = "https://stellar.expert/explorer/testnet";

const RELEASE = `${GITHUB}/handsel-agent/releases/download/v0.1.0`;
export const AGENT_PACKAGE = `${RELEASE}/handsel-agent-0.1.0.tgz`;
export const SDK_PACKAGE = `${RELEASE}/handsel-sdk-0.1.0.tgz`;

/** The same as `TESTNET.contract` in the SDK, which the home page does not load. A test compares them. */
export const CONTRACT = "CCSCUVQEPUNKKOGD7CQ4FZY7WLVAZZBL7CDADJMDEHTH4DPRPIQ2WG3Y";
