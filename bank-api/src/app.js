'use strict';

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const EventEmitter = require('events');
const { getContract } = require('./fabricGateway');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
// Serve simple static UI for events
app.use(express.static(path.join(__dirname, '..', 'public')));

// In-memory event emitter to forward chaincode events to SSE clients
const chaincodeEvents = new EventEmitter();
chaincodeEvents.setMaxListeners(100);

// Helper function to decode utf8 response
function utf8Decoder(bytes) {
    if (!bytes) return null;
    return new TextDecoder().decode(bytes);
}

/**
 * Extracts a structured error from a Fabric Gateway error.
 * If the error contains Details (endpoint + MSP ID info), those are included.
 * Per Fabric Gateway docs: Details field is populated for errors from network peers/orderers.
 * An empty Details means the error originated from the gateway peer itself.
 */
function fabricError(error) {
    const details = error?.details;
    if (details && Array.isArray(details) && details.length > 0) {
        return {
            message: error.message,
            details: details.map(d => ({
                address: d.address || d.endpoint || 'unknown',
                mspId: d.mspId || 'unknown',
                message: d.message || ''
            }))
        };
    }
    return { message: error.message };
}

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'UP', service: 'Bank Asset Fabric Gateway API' });
});

/**
 * POST /api/assets/init
 * Initialize the ledger with sample assets
 */
app.post('/api/assets/init', async (req, res) => {
    try {
        const contract = await getContract();
        const resultBytes = await contract.submitTransaction('InitLedger');
        const result = JSON.parse(utf8Decoder(resultBytes));
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error('Error in InitLedger:', error);
        res.status(500).json({ success: false, error: fabricError(error) });
    }
});

/**
 * GET /api/assets
 * Retrieve all financial asset accounts
 */
app.get('/api/assets', async (req, res) => {
    try {
        const contract = await getContract();
        const resultBytes = await contract.evaluateTransaction('GetAllAssets');
        const result = JSON.parse(utf8Decoder(resultBytes));
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error('Error in GetAllAssets:', error);
        res.status(500).json({ success: false, error: fabricError(error) });
    }
});

/**
 * GET /api/assets/:dealerId
 * Retrieve single asset details by DEALERID
 */
app.get('/api/assets/:dealerId', async (req, res) => {
    try {
        const { dealerId } = req.params;
        const contract = await getContract();
        const resultBytes = await contract.evaluateTransaction('ReadAsset', dealerId);
        const result = JSON.parse(utf8Decoder(resultBytes));
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error(`Error in ReadAsset (${req.params.dealerId}):`, error);
        res.status(404).json({ success: false, error: fabricError(error) });
    }
});

/**
 * POST /api/assets
 * Create a new asset account
 * Body: { DEALERID, MSISDN, MPIN, BALANCE, STATUS, TRANSAMOUNT, TRANSTYPE, REMARKS }
 */
app.post('/api/assets', async (req, res) => {
    try {
        const {
            DEALERID,
            MSISDN,
            MPIN,
            BALANCE,
            STATUS,
            TRANSAMOUNT,
            TRANSTYPE,
            REMARKS
        } = req.body;

        if (!DEALERID || !MSISDN) {
            return res.status(400).json({ success: false, error: 'DEALERID and MSISDN are required' });
        }

        const contract = await getContract();
        const resultBytes = await contract.submitTransaction(
            'CreateAsset',
            DEALERID,
            MSISDN,
            MPIN || '0000',
            String(BALANCE || 0),
            STATUS || 'ACTIVE',
            String(TRANSAMOUNT || 0),
            TRANSTYPE || 'INITIAL',
            REMARKS || ''
        );
        const result = JSON.parse(utf8Decoder(resultBytes));
        res.status(201).json({ success: true, data: result });
    } catch (error) {
        console.error('Error in CreateAsset:', error);
        res.status(500).json({ success: false, error: fabricError(error) });
    }
});

/**
 * PUT /api/assets/:dealerId
 * Update asset account balance, status, or transaction details
 */
app.put('/api/assets/:dealerId', async (req, res) => {
    try {
        const { dealerId } = req.params;
        const {
            MSISDN,
            MPIN,
            BALANCE,
            STATUS,
            TRANSAMOUNT,
            TRANSTYPE,
            REMARKS
        } = req.body;

        const contract = await getContract();
        const resultBytes = await contract.submitTransaction(
            'UpdateAsset',
            dealerId,
            MSISDN || '',
            MPIN || '',
            String(BALANCE !== undefined ? BALANCE : ''),
            STATUS || '',
            String(TRANSAMOUNT !== undefined ? TRANSAMOUNT : ''),
            TRANSTYPE || '',
            REMARKS || ''
        );
        const result = JSON.parse(utf8Decoder(resultBytes));
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error(`Error in UpdateAsset (${req.params.dealerId}):`, error);
        res.status(500).json({ success: false, error: fabricError(error) });
    }
});

/**
 * DELETE /api/assets/:dealerId
 * Delete asset account from world state
 */
app.delete('/api/assets/:dealerId', async (req, res) => {
    try {
        const { dealerId } = req.params;
        const contract = await getContract();
        const resultBytes = await contract.submitTransaction('DeleteAsset', dealerId);
        const result = JSON.parse(utf8Decoder(resultBytes));
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error(`Error in DeleteAsset (${req.params.dealerId}):`, error);
        res.status(500).json({ success: false, error: fabricError(error) });
    }
});

/**
 * GET /api/assets/:dealerId/history
 * Retrieve full immutable transaction history for asset
 */
app.get('/api/assets/:dealerId/history', async (req, res) => {
    try {
        const { dealerId } = req.params;
        const contract = await getContract();
        const resultBytes = await contract.evaluateTransaction('GetAssetHistory', dealerId);
        const result = JSON.parse(utf8Decoder(resultBytes));
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error(`Error in GetAssetHistory (${req.params.dealerId}):`, error);
        res.status(500).json({ success: false, error: fabricError(error) });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Bank Asset REST API server running on port ${PORT}`);
});

// Register chaincode event listener once at startup
(async () => {
    try {
        const contract = await getContract();
        if (contract && typeof contract.addContractListener === 'function') {
            // Listen for all contract events; listener name 'assetListener'
            await contract.addContractListener('assetListener', (event) => {
                try {
                    const name = event.eventName || (event.eventName === undefined ? 'unknown' : event.eventName);
                    const payload = event.payload ? new TextDecoder().decode(event.payload) : null;
                    const ev = { name, payload, timestamp: Date.now() };
                    console.log(`Chaincode event received (${name}):`, payload);
                    // forward to SSE clients
                    chaincodeEvents.emit('chaincodeEvent', ev);
                } catch (err) {
                    console.error('Error processing chaincode event:', err);
                }
            });
            console.log('Chaincode contract listener registered (assetListener)');
        } else {
            console.log('Contract listener API not available on this client version');
            // Fallback: poll the ledger for changes and emit "pollChange" events
            try {
                let lastHash = null;
                const crypto = require('crypto');
                const pollInterval = Number(process.env.EVENT_POLL_INTERVAL_MS || 2000);

                const pollFn = async () => {
                    try {
                        const latest = await contract.evaluateTransaction('GetAllAssets');
                        const payload = utf8Decoder(latest) || '';
                        const hash = crypto.createHash('sha256').update(payload).digest('hex');
                        if (lastHash && hash !== lastHash) {
                            const ev = { name: 'pollChange', payload: payload, timestamp: Date.now() };
                            console.log('Polling detected ledger change, emitting pollChange');
                            chaincodeEvents.emit('chaincodeEvent', ev);
                        }
                        lastHash = hash;
                    } catch (e) {
                        // log but don't crash the poll loop
                        console.error('Error during ledger poll:', e.message || e);
                    }
                };

                // initial run to set baseline
                await pollFn();
                setInterval(pollFn, pollInterval);
                console.log(`Started polling fallback for ledger changes every ${pollInterval}ms`);
            } catch (e) {
                console.error('Failed to start polling fallback for events:', e);
            }
        }
    } catch (err) {
        console.error('Failed to register contract listener:', err);
    }
})();

/**
 * SSE endpoint: clients connect here to receive chaincode events
 */
app.get('/events/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders && res.flushHeaders();

    const onEvent = (data) => {
        try {
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        } catch (e) {
            // ignore write errors
        }
    };

    chaincodeEvents.on('chaincodeEvent', onEvent);

    req.on('close', () => {
        chaincodeEvents.removeListener('chaincodeEvent', onEvent);
    });
});
