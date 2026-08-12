'use strict';

const grpc = require('@grpc/grpc-js');
const { connect, signers } = require('@hyperledger/fabric-gateway');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const channelName = process.env.CHANNEL_NAME || 'channel1';
const chaincodeName = process.env.CHAINCODE_NAME || 'bankasset';
const mspId = process.env.MSP_ID || 'Org1MSP';

// Path to crypto materials (relative to test-network or root)
const cryptoPath = process.env.CRYPTO_PATH || path.resolve(
    __dirname,
    '..',
    '..',
    'fabric-samples',
    'test-network',
    'organizations',
    'peerOrganizations',
    'org1.example.com'
);

// User identity paths (User1 or Admin)
const keyPath = process.env.KEY_PATH || path.join(cryptoPath, 'users', 'User1@org1.example.com', 'msp', 'keystore');
const certPath = process.env.CERT_PATH || path.join(cryptoPath, 'users', 'User1@org1.example.com', 'msp', 'signcerts');
const tlsCertPath = process.env.TLS_CERT_PATH || path.join(cryptoPath, 'peers', 'peer0.org1.example.com', 'tls', 'ca.crt');

const peerEndpoint = process.env.PEER_ENDPOINT || 'localhost:7051';
const peerHostAlias = process.env.PEER_HOST_ALIAS || 'peer0.org1.example.com';

function getFirstFile(dirPath) {
    if (!fs.existsSync(dirPath)) {
        throw new Error(`Directory does not exist: ${dirPath}`);
    }
    const files = fs.readdirSync(dirPath);
    if (!files || files.length === 0) {
        throw new Error(`No files found in directory: ${dirPath}`);
    }
    return path.join(dirPath, files[0]);
}

async function newGrpcConnection() {
    const tlsRootCert = fs.readFileSync(tlsCertPath);
    const tlsCredentials = grpc.credentials.createSsl(tlsRootCert);
    return new grpc.Client(peerEndpoint, tlsCredentials, {
        'grpc.ssl_target_name_override': peerHostAlias,
    });
}

async function newIdentity() {
    const certFile = getFirstFile(certPath);
    const credentials = fs.readFileSync(certFile);
    return { mspId, credentials };
}

async function newSigner() {
    const keyFile = getFirstFile(keyPath);
    const privateKeyPem = fs.readFileSync(keyFile);
    const privateKey = crypto.createPrivateKey(privateKeyPem);
    return signers.newPrivateKeySigner(privateKey);
}

let client;
let gateway;
let contractInstance;

async function getNetwork() {
    if (!gateway) {
        await getContract();
    }
    return gateway.getNetwork(channelName);
}

async function getContract() {
    if (contractInstance) {
        return contractInstance;
    }
    client = await newGrpcConnection();
    gateway = connect({
        client,
        identity: await newIdentity(),
        signer: await newSigner(),
        evaluateOptions: () => ({ timeout: 10 }),
        endorseOptions: () => ({ timeout: 30 }),
        submitOptions: () => ({ timeout: 10 }),
        commitStatusOptions: () => ({ timeout: 60 }),
    });

    const network = gateway.getNetwork(channelName);
    contractInstance = network.getContract(chaincodeName);
    return contractInstance;
}

module.exports = {
    getContract,
    getNetwork,
    channelName,
    chaincodeName
};
