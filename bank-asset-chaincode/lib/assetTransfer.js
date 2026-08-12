'use strict';

const { Contract } = require('fabric-contract-api');

class AssetTransferContract extends Contract {

    /**
     * InitLedger initializes the chaincode with sample financial account assets.
     */
    async InitLedger(ctx) {
        const assets = [
            {
                DEALERID: 'DLR001',
                MSISDN: '9876543210',
                MPIN: '1234',
                BALANCE: 10000.00,
                STATUS: 'ACTIVE',
                TRANSAMOUNT: 5000.00,
                TRANSTYPE: 'CREDIT',
                REMARKS: 'Initial deposit'
            },
            {
                DEALERID: 'DLR002',
                MSISDN: '9876543211',
                MPIN: '4321',
                BALANCE: 25000.50,
                STATUS: 'ACTIVE',
                TRANSAMOUNT: 2000.00,
                TRANSTYPE: 'DEBIT',
                REMARKS: 'Vendor payout'
            },
            {
                DEALERID: 'DLR003',
                MSISDN: '9876543212',
                MPIN: '9999',
                BALANCE: 500.00,
                STATUS: 'INACTIVE',
                TRANSAMOUNT: 0.00,
                TRANSTYPE: 'NONE',
                REMARKS: 'Account created'
            }
        ];

        for (const asset of assets) {
            await ctx.stub.putState(asset.DEALERID, Buffer.from(JSON.stringify(asset)));
        }
        return JSON.stringify(assets);
    }

    /**
     * CreateAsset creates a new financial asset account record in the world state.
     */
    async CreateAsset(ctx, dealerID, msisdn, mpin, balance, status, transAmount, transType, remarks) {
        const exists = await this.AssetExists(ctx, dealerID);
        if (exists) {
            throw new Error(`The asset with DEALERID ${dealerID} already exists`);
        }

        const asset = {
            DEALERID: dealerID,
            MSISDN: msisdn,
            MPIN: mpin,
            BALANCE: parseFloat(balance),
            STATUS: status || 'ACTIVE',
            TRANSAMOUNT: parseFloat(transAmount || 0),
            TRANSTYPE: transType || 'INITIAL',
            REMARKS: remarks || ''
        };

        await ctx.stub.putState(dealerID, Buffer.from(JSON.stringify(asset)));
        // Emit chaincode event for downstream listeners
        try {
            await ctx.stub.setEvent('AssetCreated', Buffer.from(JSON.stringify({ key: dealerID, asset })));
        } catch (e) {
            // non-fatal: continue
        }
        return JSON.stringify(asset);
    }

    /**
     * ReadAsset returns the asset stored in the world state with given DEALERID.
     */
    async ReadAsset(ctx, dealerID) {
        const assetJSON = await ctx.stub.getState(dealerID);
        if (!assetJSON || assetJSON.length === 0) {
            throw new Error(`The asset with DEALERID ${dealerID} does not exist`);
        }
        return assetJSON.toString();
    }

    /**
     * UpdateAsset updates an existing asset in the world state.
     */
    async UpdateAsset(ctx, dealerID, msisdn, mpin, balance, status, transAmount, transType, remarks) {
        const exists = await this.AssetExists(ctx, dealerID);
        if (!exists) {
            throw new Error(`The asset with DEALERID ${dealerID} does not exist`);
        }

        const currentAssetBytes = await ctx.stub.getState(dealerID);
        const currentAsset = JSON.parse(currentAssetBytes.toString());

        const updatedAsset = {
            DEALERID: dealerID,
            MSISDN: (msisdn && msisdn.trim().length > 0) ? msisdn : currentAsset.MSISDN,
            MPIN: (mpin && mpin.trim().length > 0) ? mpin : currentAsset.MPIN,
            BALANCE: (balance !== undefined && balance !== '' && !isNaN(parseFloat(balance))) ? parseFloat(balance) : currentAsset.BALANCE,
            STATUS: (status && status.trim().length > 0) ? status : currentAsset.STATUS,
            TRANSAMOUNT: (transAmount !== undefined && transAmount !== '' && !isNaN(parseFloat(transAmount))) ? parseFloat(transAmount) : currentAsset.TRANSAMOUNT,
            TRANSTYPE: (transType && transType.trim().length > 0) ? transType : currentAsset.TRANSTYPE,
            REMARKS: (remarks && remarks.trim().length > 0) ? remarks : currentAsset.REMARKS
        };

        await ctx.stub.putState(dealerID, Buffer.from(JSON.stringify(updatedAsset)));
        // Emit chaincode event for updates
        try {
            await ctx.stub.setEvent('AssetUpdated', Buffer.from(JSON.stringify({ key: dealerID, updatedAsset })));
        } catch (e) {
            // non-fatal
        }
        return JSON.stringify(updatedAsset);
    }

    /**
     * DeleteAsset deletes a given asset from the world state.
     */
    async DeleteAsset(ctx, dealerID) {
        const exists = await this.AssetExists(ctx, dealerID);
        if (!exists) {
            throw new Error(`The asset with DEALERID ${dealerID} does not exist`);
        }
        await ctx.stub.deleteState(dealerID);
        // Emit chaincode event for deletes
        try {
            await ctx.stub.setEvent('AssetDeleted', Buffer.from(JSON.stringify({ key: dealerID })));
        } catch (e) {
            // non-fatal
        }
        return JSON.stringify({ message: `Asset ${dealerID} deleted successfully` });
    }

    /**
     * AssetExists returns true when asset with given DEALERID exists in world state.
     */
    async AssetExists(ctx, dealerID) {
        const assetJSON = await ctx.stub.getState(dealerID);
        return assetJSON && assetJSON.length > 0;
    }

    /**
     * GetAllAssets returns all assets found in the world state.
     */
    async GetAllAssets(ctx) {
        const allResults = [];
        const iterator = await ctx.stub.getStateByRange('', '');
        let result = await iterator.next();
        while (!result.done) {
            const strValue = Buffer.from(result.value.value.toString()).toString('utf8');
            let record;
            try {
                record = JSON.parse(strValue);
            } catch (err) {
                record = strValue;
            }
            allResults.push(record);
            result = await iterator.next();
        }
        return JSON.stringify(allResults);
    }

    /**
     * GetAssetHistory returns transaction history for a key using getHistoryForKey.
     */
    async GetAssetHistory(ctx, dealerID) {
        const iterator = await ctx.stub.getHistoryForKey(dealerID);
        const history = [];

        let result = await iterator.next();
        while (!result.done) {
            const item = result.value;
            const historyRecord = {
                txId: item.txId,
                timestamp: item.timestamp,
                isDelete: item.isDelete
            };
            if (item.value && item.value.length > 0) {
                try {
                    historyRecord.value = JSON.parse(item.value.toString('utf8'));
                } catch (e) {
                    historyRecord.value = item.value.toString('utf8');
                }
            } else {
                historyRecord.value = null;
            }
            history.push(historyRecord);
            result = await iterator.next();
        }
        await iterator.close();
        return JSON.stringify(history);
    }
}

module.exports = AssetTransferContract;
