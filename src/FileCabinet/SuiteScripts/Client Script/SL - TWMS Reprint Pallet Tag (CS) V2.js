/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 *
 * @summary     SL - Reprint Pallet Tag (CS)
 * @author      peerapol  [11/04/2024] <peerapol.n@teibto.com>
 * @version     1.0 (Refactored for readability – same logic)
 */

var cRecord = null;
var format, currentRecord, runtime, search, error, record, url;
var SL_SCRIPTID = 'customscript_sl_reprint_pallet_tag_v2';

define([
    'N/format',
    'N/currentRecord',
    'N/runtime',
    'N/search',
    'N/error',
    'N/record',
    'N/url'
], function (_format, _currentRecord, _runtime, _search, _error, _record, _url) {
    format        = _format;
    currentRecord = _currentRecord;
    runtime       = _runtime;
    search        = _search;
    error         = _error;
    record        = _record;
    url           = _url;

    return {
        pageInit: pageInit,
        fieldChanged: fieldChanged,
        saveRecord: saveRecord,
        UI_goBack: UI_goBack
    };
});

/**
 * After page init
 */
function pageInit(scriptContext) {
    cRecord = scriptContext.currentRecord;
}

/**
 * Field Changed
 */
function fieldChanged(scriptContext) {
    var curRec    = scriptContext.currentRecord;
    var sublistId = scriptContext.sublistId;
    var fieldId   = scriptContext.fieldId;

    var step = curRec.getValue('custpage_step');

    console.table({
        step: step,
        sublistId: sublistId,
        fieldId: fieldId
    });

    if (step === 'selectData') {
        if (fieldId === 'custpage_pallet_tag' ||
            fieldId === 'custpage_bin_number' ||
            fieldId === 'custpage_document_number' ||
            fieldId === 'custpage_location') {
            UpdatePageTable(curRec);
        }
    }
}

/**
 * saveRecord
 * - step = selectData: lấy list pallet đã check => mở window print
 * - step != selectData: redirect tới suitelet với step=selectData
 */
function saveRecord(scriptContext) {
    var curRec = scriptContext.currentRecord;
    var step   = curRec.getValue('custpage_step');

    console.log('Selected step:', step);

    if (step === 'selectData') {
        var selectedPallet = [];
        var lineCount = curRec.getLineCount({
            sublistId: 'custpage_sublist'
        });

        for (var i = 0; i < lineCount; i++) {
            var isSelected = curRec.getSublistValue({
                sublistId: 'custpage_sublist',
                fieldId: 'col_select',
                line: i
            });

            if (isSelected) {
                var palletInternalId = curRec.getSublistValue({
                    sublistId: 'custpage_sublist',
                    fieldId: 'col_pallet_internalid',
                    line: i
                });
                console.log('palletInternalId = ', palletInternalId);
                selectedPallet.push(palletInternalId);
            }
        }

        var printSize = curRec.getValue('custpage_print_size');
        console.log('Selected selectedPallet:', selectedPallet);

        var pf_pdf_url = url.resolveScript({
            scriptId: 'customscript_pfts_pallet_tag_print',
            deploymentId: 1,
            params: {
                palletintid: selectedPallet.join(','),
                printsize: printSize
            }
        });

        window.onbeforeunload = null;
        window.open(pf_pdf_url);

        console.log('Selected pf_pdf_url:', pf_pdf_url);
    } else {
        var redirectURL = url.resolveScript({
            scriptId: SL_SCRIPTID,
            deploymentId: 2,
            params: {
                custpage_step: 'selectData',
                custpage_item: curRec.getValue('custpage_item'),
                custpage_pallet_tag: curRec.getValue('custpage_pallet_tag'),
                custpage_location: curRec.getValue('custpage_location'),
                custpage_bin_number: curRec.getValue('custpage_bin_number'),
                custpage_shipmentplan: curRec.getValue('custpage_shipmentplan')
            }
        });

        console.log('Selected RedirectURL:', redirectURL);

        if (redirectURL) {
            window.onbeforeunload = null;
            window.location.href = redirectURL;
        }
    }

    // Không block save (NetSuite ignore return value trên Suitelet form)
    return false;
}

/**
 * Nút Back trên form
 */
function UI_goBack() {
    window.onbeforeunload = null;
    history.back();
    return;
}

/**
 * Filter bảng sublist trên giao diện (jQuery)
 * - giữ nguyên logic: nếu không nhập filter => show hết
 *   nếu có filter => dòng nào match tất cả filter đã nhập thì hiện, ngược lại ẩn
 */
function UpdatePageTable() {
    var sublistId = 'custpage_sublist';

    var pallet_tag = cRecord.getValue('custpage_pallet_tag');
    var bin_number = cRecord.getValue('custpage_bin_number');
    var doc_no     = cRecord.getValue('custpage_document_number');
    var location   = cRecord.getValue('custpage_location');

    console.log(
        'pallet_tag= ' + pallet_tag +
        ' | bin_number= ' + bin_number +
        ' | doc_no= ' + doc_no +
        ' | location= ' + location
    );

    jQuery('table#custpage_sublist_splits tr.uir-list-row-tr').filter(function () {
        var lineIndex = jQuery(this).attr('id') || '0';
        lineIndex = lineIndex.replace(/[^0-9.,\-]/g, '');
        lineIndex = Number(lineIndex);

        var get_pallet_tag = cRecord.getSublistValue({
            sublistId: sublistId,
            fieldId: 'col_pallet_number',
            line: lineIndex
        });

        var get_bin_number = cRecord.getSublistValue({
            sublistId: sublistId,
            fieldId: 'col_bin_number',
            line: lineIndex
        });

        var get_doc_no = cRecord.getSublistValue({
            sublistId: sublistId,
            fieldId: 'col_item_receipt',
            line: lineIndex
        });

        var get_location = cRecord.getSublistValue({
            sublistId: sublistId,
            fieldId: 'col_location',
            line: lineIndex
        });

        var matchCount   = 0;
        var totalChecked = 0;

        if (pallet_tag) {
            totalChecked++;
            if (String(pallet_tag).includes(get_pallet_tag)) {
                matchCount++;
            }
        }

        if (bin_number) {
            totalChecked++;
            if (String(bin_number).includes(get_bin_number)) {
                matchCount++;
            }
        }

        if (doc_no) {
            totalChecked++;
            if (String(doc_no).includes(get_doc_no)) {
                matchCount++;
            }
        }

        if (location) {
            totalChecked++;
            if (String(location).includes(get_location)) {
                matchCount++;
            }
        }

        console.log('totalChecked : ' + totalChecked + ' | matchCount : ' + matchCount);

        // Nếu không nhập filter (totalChecked = 0) => 0 == 0 => show hết
        var canUse = (totalChecked === matchCount);
        console.log('canUse=' + canUse);

        jQuery(this).toggle(!!canUse);

        return;
    });
}