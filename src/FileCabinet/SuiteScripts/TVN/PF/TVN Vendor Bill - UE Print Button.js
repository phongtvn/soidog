/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript

 * @summary     UE Button Print Withholding Certificate
 * @author      Patchareeya  [18-Nov-2020] <b6008611@g.sut.ac.th>
 *
 * @version     1.0
 *
 * @version     1.1 Kamthorn [29-Jun-2022] <kamthorn@teibto.com>
 * - Add condition PF PF WHT Certificate Old Version & WHT Certificate New Version 
 *
 */

var runtime, auth, crypto, email, encode, error, format, http, record, render, search, task, redirect, url, libCode, libVDP;

define([ 'N/runtime', 'N/auth', 'N/crypto', 'N/email', 'N/encode', 'N/error', 'N/format', 'N/http', 'N/record', 'N/render', 'N/search', 'N/task',
        'N/redirect', 'N/url', '../../lib/Libraries Code 2.0.220622.js' ],
/**
 * @param {auth} _auth
 * @param {crypto} _crypto
 * @param {email} _email
 * @param {encode} _encode
 * @param {error} _error
 * @param {format} _format
 * @param {http} _http
 * @param {record} _record
 * @param {render} _render
 * @param {search} _search
 * @param {url} _url
 * @param {task} _task
 * @param {libCode_200414} _libCode
 * @param {Object} _libVDP
 */
function(_runtime, _auth, _crypto, _email, _encode, _error, _format, _http, _record, _render, _search, _task, _redirect, _url, _libCode) {
	runtime = _runtime;
	auth = _auth;
	crypto = _crypto;
	email = _email;
	encode = _encode;
	error = _error;
	format = _format;
	http = _http;
	record = _record;
	render = _render;
	search = _search;
	task = _task;
	redirect = _redirect;
	url = _url;
	libCode = _libCode;

	return {
		beforeLoad : BeforeLoad,
	// beforeSubmit : BeforeSubmit,
	// afterSubmit : AfterSubmit,
	};
});

function BeforeLoad(scriptContext) {
	// ==================== Define Default Variable
	var newRecord = scriptContext.newRecord;
	var type = scriptContext.type;
	var form = scriptContext.form;

	var recid = newRecord.id;
	var rectype = newRecord.type;
	timer = new Date();
	// ============================================

	if (type == 'view') {

		if (runtime.executionContext === runtime.ContextType.USER_INTERFACE && !!recid) {

			var filters = new Array();
			filters.push({
				name : 'custrecord_whtpay_parenttransaction',
				operator : search.Operator.IS,
				values : recid
			});
			var ssCheckButton = libCode.loadSavedSearch('customrecord_thl_whtpayable', 'customsearch_thl_whtpayableprintbutton', filters);
			// 0: nlobjSearchColumn {name: "custrecord_whtpay_parenttransaction", join: null, summary: "MAX", type: "select", label: "Parent Transaction", …}
			// 1: nlobjSearchColumn {name: "custrecord_whtpay_withholdingtaxdate", join: null, summary: "GROUP", type: "date", label: "Withholding Tax Date", …}
			// 2: nlobjSearchColumn {name: "custrecord_whtpay_withholdingtaxno", join: null, summary: "GROUP", type: "text", label: "Withholding Tax No.", …}
			// 3: nlobjSearchColumn {name: "custrecord_whtpay_pndtype", join: null, summary: "GROUP", type: "select", label: "PND Type", …}
			// 4: nlobjSearchColumn {name: "custrecord_whtpay_withholdingtaxname", join: null, summary: "GROUP", type: "select", label: "Withholding Tax Name", …}
			// 5: nlobjSearchColumn {name: "custrecord_whtpay_posting", join: null, summary: "GROUP", type: "checkbox", label: "Posting", …}
			// 6: nlobjSearchColumn {name: "custrecord_whtpay_subsidiary", join: null, summary: "GROUP", type: "select", label: "Subsidiary", …}
			// 7: nlobjSearchColumn {name: "custrecord_whtpay_location", join: null, summary: "GROUP", type: "select", label: "Location", …}
			log.debug('BeforeLoad ' + recid, 'ssCheckButton: ' + ssCheckButton.length);

			if (!!ssCheckButton && ssCheckButton.length > 0) {
				var isShowPrintPND54 = false;
				var isShowPrintWHT = false;
				var print_wht_cer_new_version = true;
				var wht_setup_id = '';

				for (var i = 0; i < ssCheckButton.length; i++) {
					var pndType = ssCheckButton[i].getValue({
						name : "custrecord_whtpay_pndtype",
						summary : "GROUP"
					});
					var mappingPndType = {
						PND1 : 1,
						PND2 : 2,
						PND3 : 3,
						PND53 : 4,
						PND54 : 5,
					};
					if (isShowPrintPND54 == false) {
						if (pndType == mappingPndType.PND54) isShowPrintPND54 = true;
					}

					if (isShowPrintWHT == false) {
						if (pndType == mappingPndType.PND1 || pndType == mappingPndType.PND2 || pndType == mappingPndType.PND3 || pndType == mappingPndType.PND53) {
							isShowPrintWHT = true;
						}
					}
				}

				log.debug('BeforeLoad ' + recid, 'isShowPrintPND54: ' + isShowPrintPND54 + ', isShowPrintWHT: ' + isShowPrintWHT);

				if (isShowPrintWHT == true) {

					// ################################################################################################
				    // ===== SaveSearch - THL Withholding Tax Setup
				    // ################################################################################################
				    var filters = [];
				    	filters.push(search.createFilter({ name: 'isinactive', join: null, operator: 'is', values: 'F' }));
				    	filters.push(search.createFilter({ name: 'custrecord_whtset_withholdingtaxtype', join: null, operator: 'is', values: 3 })); //Withholding Tax Payable

				    var columns = [];
				        columns.push(search.createColumn({ name: 'internalid', sort: search.Sort.DESC }));
				        columns.push(search.createColumn({ name: 'custrecord_whtset_defaultnewprintwhtcer' }));
				        columns.push(search.createColumn({ name: 'custrecord_whtset_defaultnewprint_pnd54' }));

					var ss_wht_setup = libCode.loadSavedSearch('customrecord_thl_withholdingtaxsetup', null, filters, columns);

				    if(ss_wht_setup != null && ss_wht_setup.length > 0){
				    	print_wht_cer_new_version = ss_wht_setup[0].getValue({ name: 'custrecord_whtset_defaultnewprintwhtcer' });
				    	wht_setup_id = ss_wht_setup[0].id;
				    }

				    log.debug('BeforeLoad', 'print_wht_cer_new_version: ' + print_wht_cer_new_version);
				    

				    if(!print_wht_cer_new_version){

				    	// ################################################################################################
						// ===== PF WHT Certificate Old Version
						// ################################################################################################
						var pf_wt_url = url.resolveScript({
							scriptId : "customscript_thl_wht_pf_withholding_tax",
							deploymentId : 1,
							params : {
								rectype : rectype,
								recid : recid,
								wht_setup_id : wht_setup_id
							}
						});
						var script = " a = ''; var url = '" + pf_wt_url + "'; window.open(url);";

						var print_wt_button = scriptContext.form.addButton({
							id : 'custpage_print_withholding_button',
							label : 'Print Withholding Cert.',
							functionName : script
						});


					}else{

						// ################################################################################################
						// ===== PF WHT Certificate New Version
						// ################################################################################################
						var pf_wt_cer_url = url.resolveScript({
							scriptId : "customscript_tvn_wht_pf_wht_certificate",
							deploymentId : 1,
							params : {
								rectype : rectype,
								recid : recid,
								wht_setup_id : wht_setup_id
							}
						});
						var script = " a = ''; var url = '" + pf_wt_cer_url + "'; window.open(url);";

						var print_wt_button = scriptContext.form.addButton({
							id : 'custpage_print_wht_cert_button',
							label : 'Print Withholding Cer',
							functionName : script
						});

					}

				}

				if (isShowPrintPND54 == true) {
					var pf_wt_url = url.resolveScript({
						scriptId : "customscript_thl_pnd54_pf_pnd54",
						deploymentId : 1,
						params : {
							rectype : rectype,
							recid : recid,
							pndtype : 5
						}
					});
					var script = " a = ''; var url = '" + pf_wt_url + "'; window.open(url);";

					var print_wt_button_pnd54 = scriptContext.form.addButton({
						id : 'custpage_print_pnd54_button',
						label : 'Print PND54',
						functionName : script
					});
				}
			}

		}

	}


}

