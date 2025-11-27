/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 *
 * @summary     SL - Reprint Pallet Tag
 * @author      peerapol  [11/04/2024] <peerapol.n@teibto.com>
 * @version     1.0 (Refactored for readability – same logic)
 */

var SL_SCRIPTID = 'customscript_sl_reprint_pallet_tag_v2';

var record, render, file, format, runtime, config, search, xml, ui, task, url, redirect, libCode;

define([
    'N/config',
    'N/file',
    'N/format',
    'N/record',
    'N/render',
    'N/runtime',
    'N/search',
    'N/xml',
    'N/ui/serverWidget',
    'N/task',
    'N/url',
    'N/redirect',
    'SuiteScripts/lib/Libraries Code 2.0.220622.js'
], function (
    _config,
    _file,
    _format,
    _record,
    _render,
    _runtime,
    _search,
    _xml,
    _ui,
    _task,
    _url,
    _redirect,
    _libCode
) {
    config   = _config;
    file     = _file;
    format   = _format;
    record   = _record;
    render   = _render;
    runtime  = _runtime;
    search   = _search;
    xml      = _xml;
    ui       = _ui;
    task     = _task;
    url      = _url;
    redirect = _redirect;
    libCode  = _libCode;

    return {
        onRequest: OnRequest
    };
});

/**
 * Suitelet entry point
 *
 * @param {Object} context
 * @param {ServerRequest} context.request
 * @param {ServerResponse} context.response
 */
function OnRequest(context) {
    var timer = new Date(); // chỉ để debug nếu cần
    var request  = context.request;
    var response = context.response;

    try {
        var role      = runtime.getCurrentUser().role;
        var isHaveSub = runtime.isFeatureInEffect({ feature: 'SUBSIDIARIES' });

        log.debug({ title: 'isHaveSub', details: isHaveSub });

        var params       = request.parameters || {};
        var step         = params.custpage_step || null;
        var item         = params.custpage_item || null;
        var palletTag    = params.custpage_pallet_tag || null;
        var location     = params.custpage_location || null;
        var binNumber    = params.custpage_bin_number || null;
        var shipmentPlan = params.custpage_shipmentplan || null;

        log.debug({ title: 'params', details: params });
        log.debug({ title: 'step', details: step });

        var form = ui.createForm({
            title: 'SL - Print Tag Label'
        });
        form.clientScriptFileId = 1989;
        // form.clientScriptModulePath = 'SuiteScripts/Client Script/SL - TWMS Reprint Pallet Tag (CS) V2.js';

        // STEP 1: Màn hình filter ban đầu
        if (!step) {
            buildInitialFilterForm(form, step);
        }
        // STEP 2: Màn hình selectData – hiển thị list pallet, filter, print size
        else if (step === 'selectData') {
            buildSelectDataForm({
                form: form,
                step: step,
                palletTag: palletTag,
                binNumber: binNumber,
                item: item,
                location: location,
                shipmentPlan: shipmentPlan
            });
        }

        response.writePage(form);
    } catch (e) {
        log.error('error : ', e);
    }
}

/**
 * Build màn hình filter ban đầu (Step = null)
 * @param {Form} form
 * @param {string|null} step
 */
function buildInitialFilterForm(form, step) {
    var fieldStep = form.addField({
        id: 'custpage_step',
        type: ui.FieldType.TEXT,
        label: 'Step'
    });
    fieldStep.updateDisplayType({ displayType: ui.FieldDisplayType.HIDDEN });
    fieldStep.defaultValue = step;

    form.addField({
        id: 'custpage_shipmentplan',
        type: ui.FieldType.TEXT,
        label: 'Shipment Plan'
    });

    form.addField({
        id: 'custpage_item',
        type: ui.FieldType.SELECT,
        label: 'Item',
        source: 'item'
    });

    form.addField({
        id: 'custpage_pallet_tag',
        type: ui.FieldType.TEXT,
        label: 'Pallet Tag No.'
    });

    form.addField({
        id: 'custpage_location',
        type: ui.FieldType.SELECT,
        label: 'Location',
        source: 'location'
    });

    form.addField({
        id: 'custpage_bin_number',
        type: ui.FieldType.TEXT,
        label: 'Bin Number'
    });

    form.addSubmitButton({
        id: 'custpage_next',
        label: 'Search'
    });
}

/**
 * Build màn hình Step = selectData
 * - Hiển thị filter group + sublist pallet
 * - Load data từ saved search
 */
function buildSelectDataForm(options) {
    var form         = options.form;
    var step         = options.step;
    var palletTag    = options.palletTag;
    var binNumber    = options.binNumber;
    var item         = options.item;
    var location     = options.location;
    var shipmentPlan = options.shipmentPlan;

    // Hidden step
    var fieldStep = form.addField({
        id: 'custpage_step',
        type: ui.FieldType.TEXT,
        label: 'Step'
    });
    fieldStep.updateDisplayType({ displayType: ui.FieldDisplayType.HIDDEN });
    fieldStep.defaultValue = step;

    // Field group Filter
    var primaryGroup = form.addFieldGroup({
        id: 'primary_group',
        label: 'Filter'
    });

    var fPallet = form.addField({
        id: 'custpage_pallet_tag',
        type: ui.FieldType.TEXT,
        label: 'Pallet Tag No.',
        container: 'primary_group'
    });
    fPallet.defaultValue = palletTag;

    var fBin = form.addField({
        id: 'custpage_bin_number',
        type: ui.FieldType.TEXT,
        label: 'Bin Number',
        container: 'primary_group'
    });
    fBin.defaultValue = binNumber;

    var fDocNo = form.addField({
        id: 'custpage_document_number',
        type: ui.FieldType.TEXT,
        label: 'Document No.',
        container: 'primary_group'
    });
    fDocNo.defaultValue = item;

    var fLocation = form.addField({
        id: 'custpage_location',
        type: ui.FieldType.TEXT,
        label: 'Location',
        container: 'primary_group'
    });
    fLocation.defaultValue = location;

    var fShipmentPlan = form.addField({
        id: 'custpage_shipmentplan',
        type: ui.FieldType.TEXT,
        label: 'Shipment Plan',
        container: 'primary_group'
    });
    fShipmentPlan.defaultValue = shipmentPlan;

    var fPrintSize = form.addField({
        id: 'custpage_print_size',
        type: ui.FieldType.SELECT,
        label: 'Printing Size',
        container: 'primary_group'
    });
    fPrintSize.addSelectOption({ value: 'A', text: 'Small (QR Code 12*25mm)' });
    fPrintSize.addSelectOption({ value: 'B', text: 'Regular (QR Code 20*40)' });
    fPrintSize.isMandatory = true;

    // Sublist Pallet
    var sublist = buildPalletSublist(form);

    // Load Data từ saved search
    var palletData = loadPalletShipmentData(item, palletTag, shipmentPlan);
    var palletDataWithOnHand = enrichPalletDataWithOnHand(palletData, location, binNumber);

    // Render ra sublist
    fillPalletSublist(sublist, palletDataWithOnHand);

    // Buttons
    form.addSubmitButton({ id: 'custpage_next', label: 'Print Pallet Tag' });
    form.addButton({ id: 'cust_page_back', label: 'Back', functionName: 'UI_goBack()' });
}

/**
 * Tạo sublist Pallet List
 * @param {Form} form
 * @returns {Sublist}
 */
function buildPalletSublist(form) {
    var sublist = form.addSublist({
        id: 'custpage_sublist',
        type: ui.SublistType.LIST,
        label: 'Pallet List'
    });

    // Checkbox chọn pallet
    sublist.addField({
        id: 'col_select',
        type: ui.FieldType.CHECKBOX,
        label: 'Select Pallet'
    });

    sublist.addField({
        id: 'col_pallet_internalid',
        type: ui.FieldType.TEXT,
        label: 'Pallet Lot id'
    });

    sublist.addField({
        id: 'col_pallet_number',
        type: ui.FieldType.TEXT,
        label: 'Pallet Number'
    });

    sublist.addField({
        id: 'col_lot',
        type: ui.FieldType.TEXT,
        label: 'Lot'
    });

    sublist.addField({
        id: 'col_sp',
        type: ui.FieldType.TEXT,
        label: 'Shipment Plan'
    });

    var fTrans = sublist.addField({
        id: 'col_transaction',
        type: ui.FieldType.SELECT,
        label: 'Transaction',
        source: 'transaction'
    });
    fTrans.updateDisplayType({ displayType: ui.FieldDisplayType.DISABLED });

    var fIRId = sublist.addField({
        id: 'col_item_receipt_id',
        type: ui.FieldType.SELECT,
        label: 'Item Receipt Id',
        source: 'itemreceipt'
    });
    fIRId.updateDisplayType({ displayType: ui.FieldDisplayType.HIDDEN });

    sublist.addField({
        id: 'col_item_receipt',
        type: ui.FieldType.TEXT,
        label: 'Item Receipt'
    });

    sublist.addField({
        id: 'col_item_id',
        type: ui.FieldType.TEXT,
        label: 'Item Id'
    });

    sublist.addField({
        id: 'col_item',
        type: ui.FieldType.TEXT,
        label: 'Item'
    });

    sublist.addField({
        id: 'col_item_name',
        type: ui.FieldType.TEXT,
        label: 'Item Name'
    });

    sublist.addField({
        id: 'col_quantity_shipment_plan',
        type: ui.FieldType.FLOAT,
        label: 'Quantity Shipment Plan'
    });

    sublist.addField({
        id: 'col_quantity_on_hand',
        type: ui.FieldType.FLOAT,
        label: 'QTY On hand'
    });

    var fLoc = sublist.addField({
        id: 'col_location',
        type: ui.FieldType.TEXT,
        label: 'Location'
    });
    fLoc.updateDisplayType({ displayType: ui.FieldDisplayType.DISABLED });

    sublist.addField({
        id: 'col_bin_number',
        type: ui.FieldType.TEXT,
        label: 'Bin Number'
    });

    return sublist;
}

/**
 * Load dữ liệu pallet từ customsearch_reprint_pallettag_splotinfo
 * @returns {Object} - map index (pallet + item) -> data
 */
function loadPalletShipmentData(item, palletTag, shipmentPlan) {
    var palletData = {};

    var filter = [];

    if (item) {
        filter.push({
            name: 'custrecord_twms_pl_item',
            operator: search.Operator.ANYOF,
            values: item
        });
    }

    if (palletTag) {
        filter.push({
            name: 'custrecord_twms_pl_palletnumber',
            operator: search.Operator.STARTSWITH,
            values: palletTag
        });
    }

    if (shipmentPlan) {
        filter.push({
            name: 'idtext',
            join: 'custrecord_twms_pl_shipmentplan',
            operator: search.Operator.STARTSWITH,
            values: shipmentPlan
        });
    }

    var ssShipmentPlan = libCode.loadSavedSearch(
        null,
        'customsearch_reprint_pallettag_splotinfo',
        filter,
        null,
        null,
        null,
        null
    );

    if (ssShipmentPlan && ssShipmentPlan.length > 0) {
        for (var i = 0; i < ssShipmentPlan.length; i++) {
            var internalid      = ssShipmentPlan[i].getValue('id');
            var palletNumber    = ssShipmentPlan[i].getValue('custrecord_twms_pl_palletnumber');
            var lot             = ssShipmentPlan[i].getValue('custrecord_twms_pl_lot');
            var transaction     = ssShipmentPlan[i].getValue('custrecord_twms_pl_transaction');
            var itemReceived    = ssShipmentPlan[i].getValue('custrecord_twms_linkitemreceived');
            var itemReceivedDoc = ssShipmentPlan[i].getText('custrecord_twms_linkitemreceived');
            var itemId          = ssShipmentPlan[i].getValue('custrecord_twms_pl_item');
            var itemName        = ssShipmentPlan[i].getText('custrecord_twms_pl_item');
            var itemDisplayName = ssShipmentPlan[i].getValue({
                name: 'displayname',
                join: 'CUSTRECORD_TWMS_PL_ITEM'
            });
            var quantity   = ssShipmentPlan[i].getValue('custrecord_twms_pl_quantity');
            var spText     = ssShipmentPlan[i].getText('custrecord_twms_pl_shipmentplan');
            var indexKey   = palletNumber + '_' + itemId;

            palletData[indexKey] = {
                internalid:      internalid || null,
                palletNumber:    palletNumber || null,
                lot:             lot || null,
                transaction:     transaction || null,
                itemReceived:    itemReceived || null,
                itemReceivedDocNo: itemReceivedDoc || null,
                item:            itemId || null,
                itemName:        itemName || null,
                itemDisplayName: itemDisplayName || null,
                quantity:        quantity || null,
                onHand:          0,
                location:        null,
                binNumber:       null,
                shipmentPlan:    spText || null
            };
        }
    }

    return palletData;
}

/**
 * Load on-hand từ customsearch_twms_onhand_4 và merge vào palletData
 */
function enrichPalletDataWithOnHand(palletData, location, binNumber) {
    var filter = [];

    if (location) {
        filter.push({
            name: 'location',
            operator: search.Operator.ANYOF,
            values: location
        });
    }

    if (binNumber) {
        filter.push({
            name: 'binnumber.binnumber',
            operator: search.Operator.STARTSWITH,
            values: binNumber
        });
    }

    var ssPalletLot = libCode.loadSavedSearch(
        'inventoryBalance',
        'customsearch_twms_onhand_4',
        filter,
        null,
        null,
        null,
        null
    );

    if (ssPalletLot && ssPalletLot.length > 0) {
        for (var i = 0; i < ssPalletLot.length; i++) {
            var palletNumber = ssPalletLot[i].getValue('binnumber');
            var itemId       = ssPalletLot[i].getValue('item');
            var onHand       = ssPalletLot[i].getValue('onhand');
            var locId        = ssPalletLot[i].getValue('location');
            var locName      = ssPalletLot[i].getText('location');
            var binRef       = ssPalletLot[i].getValue({
                name: 'custrecord_twms_refbin',
                join: 'binNumber'
            });

            var indexKey = palletNumber + '_' + itemId;

            if (palletData[indexKey]) {
                palletData[indexKey].onHand   = onHand || null;
                palletData[indexKey].location = locName || null;
                palletData[indexKey].binNumber = binRef || null;
            }
        }
    }

    // Convert object -> array
    var result = [];
    for (var key in palletData) {
        if (palletData.hasOwnProperty(key)) {
            result.push(palletData[key]);
        }
    }

    log.debug('Array:', JSON.stringify(result));
    return result;
}

/**
 * Fill dữ liệu vào sublist
 * @param {Sublist} sublist
 * @param {Array} dataArray
 */
function fillPalletSublist(sublist, dataArray) {
    if (!dataArray || !dataArray.length) return;

    for (var i = 0; i < dataArray.length; i++) {
        var row = dataArray[i];

        sublist.setSublistValue({
            id: 'col_pallet_internalid',
            line: i,
            value: row.internalid
        });

        sublist.setSublistValue({
            id: 'col_pallet_number',
            line: i,
            value: row.palletNumber
        });

        sublist.setSublistValue({
            id: 'col_lot',
            line: i,
            value: row.lot
        });

        sublist.setSublistValue({
            id: 'col_sp',
            line: i,
            value: row.shipmentPlan
        });

        sublist.setSublistValue({
            id: 'col_transaction',
            line: i,
            value: row.transaction
        });

        sublist.setSublistValue({
            id: 'col_item_receipt_id',
            line: i,
            value: row.itemReceived
        });

        sublist.setSublistValue({
            id: 'col_item_receipt',
            line: i,
            value: row.itemReceivedDocNo
        });

        sublist.setSublistValue({
            id: 'col_item_id',
            line: i,
            value: row.item
        });

        sublist.setSublistValue({
            id: 'col_item',
            line: i,
            value: row.itemName
        });

        sublist.setSublistValue({
            id: 'col_item_name',
            line: i,
            value: row.itemDisplayName
        });

        sublist.setSublistValue({
            id: 'col_quantity_shipment_plan',
            line: i,
            value: row.quantity
        });

        sublist.setSublistValue({
            id: 'col_quantity_on_hand',
            line: i,
            value: row.onHand
        });

        sublist.setSublistValue({
            id: 'col_location',
            line: i,
            value: row.location
        });

        sublist.setSublistValue({
            id: 'col_bin_number',
            line: i,
            value: row.binNumber
        });
    }
}