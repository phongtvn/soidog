/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 *
 * @summary Create print form
 *
 * @author PF TEAM [29-3-2023]
 * Witoon       <witoon@teibto.com>
 * Jatupol      <jatupol@teibto.com>
 * Chaloempon   <Chaloempon@teibto.com>
 * Kritsada     <kritsada@teibto.com>
 *
 * @version 1
 * @requires Libraries Code 2.0.200414.js
 * @requires THL Libraries For PF.js
 * @requires Libraries Font For PF.js
 *
 *  1.1 [2025-10-24] : Stop Siripong <siripong@teibto.com>
 */

var record, render, file, format, runtime, config, search, xml, url, libCode, thlLib, fontlib;


// ################################################################################################
// ################################################################################################
var PAGE_COUNT = 1;

var PAGE_LINE_ONLYONE = 23;   //line สูงสุดใน 1 หน้า  กรณี มี หน้าเดียว
var PAGE_LINE_FIRST = 23;   //line สูงสุดใน หน้าแรก กรณี มี มากกว่า 1 หน้า
var PAGE_LINE_END = 23;   //line สูงสุดใน สุดท้าย  กรณี มี มากกว่า 1 หน้า
var PAGE_LINE_MIDDLE = 23;   //line สูงสุดใน กลาง   กรณี มี มากกว่า 2 หน้า

var CHAR_OF_LINE_CODE = 67; // จำนวน charecter สูงสุด ใน column Item Code เพื่อใช้คำนวณ บรรทัด
var CHAR_OF_LINE_DESC = 36; // จำนวน charecter สูงสุด ใน column Item Description เพื่อใช้คำนวณ บรรทัด
var CHAR_OF_REMARK = 64; //จำนวน charecter สูงสุด ใน Remark / หมายเหตุ: เพื่อใช้นับ count line

var LINE_Of_Summary_Total = 5;   //จำนวน line ทังหมดของ SUMMARY_TOTAL
var LINE_OF_PAGE_RemarkLine = 5;   //จำนวน line ทังหมดของ Remark
var LINE_OF_PAGE_Footer = 0;   //จำนวน line ทังหมดของ Footer
var LINE_Of_NewRemark = 0;
var DF_MaxDigits = 2;
var folder_printout = 0;
var Doc_No_Name = '';

var SS_HeaderID = 'customsearch_pfts_pallettag';
var SS_RefPOID = 'customsearch_pfts_pallettag_ref_po'; // PFTS_Pallet Tag Ref PO
var SS_HeaderID2 = 'customsearch_pftsinvdetailforpallet';//PFTS_Pallet Tag 2 
var SS_HeaderID3 = 'customsearch_pftspoforpallettag'; //PFTS_Pallet Tag 3
var SS_PalletPF_ID = 'customsearch_pfts_pallettag_record_pf'; //PFTS_Custom Pallet Tag Print Form

var SS_LineID = 'customsearch_pfts_purchaseorder_4ln'
var SS_CompanyID = 'customsearch_company_branch_address_4hd';


var HTML_File_A4 = 'SuiteScripts/Print Form Script/PFTS_Pallet_Tag_Form.html';
var HTML_File_PP = 'SuiteScripts/Print Form Script/PFTS_Pallet_Tag_Form.html';

var Doc_NameTH = 'AssetTagLabel';
var Doc_NameENG = 'AssetTagLabel';
var PFTS_DocPrintName = Doc_NameENG;
var URL_Path_File = '../';
var URL_Path_File_Lib = URL_Path_File + 'lib/';
var Logo_Main = URL_Path_File_Lib + 'Logo_Company/Logo_Company.jpg';

// ################################################################################################
// ################################################################################################


define(['N/config', 'N/file', 'N/format', 'N/record', 'N/render', 'N/runtime', 'N/search', 'N/xml', 'N/url', URL_Path_File_Lib + 'Libraries Code 2.0.220622.js', URL_Path_File_Lib + 'THL Libraries For PF.js', URL_Path_File_Lib + 'Libraries Font For PF.js'],
    /**
     * @param {config} _config
     * @param {file} _file
     * @param {format} _format
     * @param {record} _record
     * @param {render} _render
     * @param {runtime} _runtime
     * @param {search} _search
     * @param {url} _url
     * @param {xml} _xml
     * @param {libCode} _libCode
     */
    function (_config, _file, _format, _record, _render, _runtime, _search, _xml, _url, _libCode, _thlLib, _libCode_font) {
        config = _config;
        file = _file;
        record = _record;
        render = _render;
        runtime = _runtime;
        search = _search;
        xml = _xml;
        format = _format;
        url = _url;
        libCode = _libCode;
        thlLib = _thlLib;
        libCode_font = _libCode_font;
        return {
            onRequest: OnRequest
        };
    });

/**
 * Definition of the Suitelet script trigger point.
 *
 * @param {Object} context
 * @param {ServerRequest} request context.request - Encapsulation of the incoming request
 * @param {ServerResponse} response context.response - Encapsulation of the Suitelet response
 * @Since 2015.2
 */

function OnRequest(context, request, response) {
    // ===== Define Default Variable  ===========
    request = context.request;
    response = context.response;

    // ################################################################################################
    // ===== Define Variable  ==========
    // ################################################################################################

    // ===== Request Parameter  =====
    var params = request.parameters;
    log.debug('params', params)
    var recType = params.rectype;
    var recid = params.recid;
    var palletintid = params.palletintid;
    log.debug('palletintid', palletintid + '  ||  ' + JSON.stringify(palletintid))
    if (!!recid) {
        recid = recid.split(",");
    }
    if (!!palletintid) {
        palletintid = palletintid.split(",");
    }

    var fid_folder = ''//thlLib.getFolder(5);
    var PFTS_ShowSignature = ''//thlLib.PFTS_ShowSignature(5);

    if (!!fid_folder) {
        folder_printout = fid_folder;
    }
    if (!!params.fid) {
        folder_printout = params.fid;
    }

    // log.debug({ title:'recId_'+recid.length, details: recid} );

    var td = params.td;  // แสดงข้อมูล จำลอง
    var tl = params.tl;  // แสดงเส้นตาราง
    var ts = params.ts;  // จำนวนวน Loop Line Number
    var tp = params.tp;  // จำนวนวน หน้า ที่แสดง Number
    var wm = params.wm;  // แสดง Water mark
    var fp = params.fp;  // แสดงหน้าเปล่า
    var rp = params.rp;  // รับค่า Re-Print T = True
    var a4 = params.a4;  // แสดงหน้า A4   หรือ  Pre- Print
    var showpdf = params.showpdf; // แสดงหน้า  PDF

    var printsize = params.printsize;

    log.debug('printsize', printsize)

    // ===== Request Parameter  =====
    // ==============================
    // ===== Temporary =====

    var THIS_PAGE_LINE_ONLYONE = PAGE_LINE_ONLYONE;
    var THIS_PAGE_LINE_END = PAGE_LINE_END;
    var THIS_PAGE_LINE_FIRST = PAGE_LINE_FIRST;
    var THIS_PAGE_LINE_MIDDLE = PAGE_LINE_MIDDLE;

    var fileObj = null;
    var recObj = null; // For Load Record
    var pdf = new Array();
    var metaObj = new Object();
    var recordObj = new Object();
    var newfile = null;

    //จับว่าใครเป็นคน run script
    var myUser = runtime.getCurrentUser();
    var userID = myUser.id; //id ผู้ใช้
    var userName = myUser.name;
    var userRole = myUser.role;

    var Header_obj = new Object();
    var Line_Obj = new Object;
    var Entity_obj = new Object();
    var Comp_Logo_Obj = {};

    var br = '<br/>';
    var mssg = 'Miss match Label';

    var ExRate = 1;
    var Currency_Sign = 'THB';

    var GROUPArr = new Array();
    var PAGEArr = new Array();

    var PrintCount = 1;
    var DF_MaxDigits = 2;

    var dateNow = format.format({
        value: new Date(),
        type: format.Type.DATETIME,
        timezone: format.Timezone.ASIA_BANGKOK
    });

    var aa = 'aaaaaaaaaaaaaaaaaaaaaa'
    var aaa = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'

    // ===== Temporary =====
    // ==============================

    if (tl == 't' || tl == 'T') {
        metaObj["tableline"] = '<style> ' + 'table, th, td { border: 0.1px solid red; } ' + ' </style>';
    }

    // ##################################################################################################

    a4 = "T";
    if (a4 == 'T') {

        a4 = true;
        var URL_Path_File_HTML = HTML_File_A4;

    } else {

        a4 = false;
        var URL_Path_File_HTML = HTML_File_PP;
        var PAGE_LINE_PP = 20;   //line สูงสุดใน 1 หน้า  กรณี มี หน้าเดียว

        PAGE_LINE_ONLYONE = PAGE_LINE_PP;

        PAGE_LINE_END = PAGE_LINE_PP;
        PAGE_LINE_FIRST = PAGE_LINE_PP;
        PAGE_LINE_MIDDLE = PAGE_LINE_PP;
    }
    // ##################################################################################################

    fileObj = file.load({id: URL_Path_File_HTML});
    var info_html = fileObj.getContents();

    metaObj["title"] = Doc_NameENG;
    metaObj["subject"] = Doc_NameENG;

    metaObj['ThaiFont_Regular'] = xml.escape({xmlText: file.load({id: URL_Path_File_Lib + 'Fonts/TH_Sarabun.ttf'}).url});
    metaObj['ThaiFont_Bold'] = xml.escape({xmlText: file.load({id: URL_Path_File_Lib + 'Fonts/TH_Sarabun_Bold.ttf'}).url});
    metaObj['ThaiFont_Italic'] = xml.escape({xmlText: file.load({id: URL_Path_File_Lib + 'Fonts/TH_Sarabun_Italic.ttf'}).url});
    metaObj['ThaiFont_BoldItalic'] = xml.escape({xmlText: file.load({id: URL_Path_File_Lib + 'Fonts/TH_Sarabun_Bold_Italic.ttf'}).url});

    // ************************************************************************************************
    // ************************************************************************************************
    if (!!recid || !!palletintid) {
        // ************************************************************************************************
        // ************************************************************************************************
        // ################################################################################################
        // ===== Load Data
        // ################################################################################################
        // ################################################################################################
        // ===== Header
        // ################################################################################################

        var key = '';
        var ApplyRef_arr = new Array();
        var Entity_ID_Arr = new Array();
        var DPT_Arr = new Array();
        var SS_Filters = new Array();
        var SS_Column = new Array();

        // ################################################################################################
        // ===== Save Search Load
        // ################################################################################################
        //log.debug({ title: 'recid', details: recid });
        if (!!palletintid) {
            SS_Filters.push(search.createFilter({
                name: 'internalid',
                join: null,
                operator: 'anyof',
                values: palletintid
            }));
        } else {
            SS_Filters.push(search.createFilter({
                name: 'custrecord_twms_pl_shipmentplan',
                join: null,
                operator: 'anyof',
                values: recid
            }));
        }

        log.debug({title: 'SS_Filters', details: SS_Filters});
        var SS_Header = libCode.loadSavedSearch('customrecord_twms_palletandlotinfo', SS_HeaderID, SS_Filters, SS_Column);
        log.debug({title: 'SS_Header_1 ||  length = ' + SS_Header.length, details: SS_Header});

        //var SS_ItemLine = libCode.loadSavedSearch('transaction', SS_LineID, SS_Filters, SS_Column);

        // ################################################################################################
        // ===== Save Search Load
        // ################################################################################################
        // #####################################################################################################################
        // #####################################################################################################################
        // ===== Get Data For Header ========
        // #####################################################################################################################

        var CompID_arr = [];
        var filter_PO_Arr = [];
        var CIH = new Array();
        var POInternalID_arr = [];
        var PO_ref_PL_obj = {};

        if (!!SS_Header && SS_Header.length > 0) {
            //============= Get Colums Index for Label Matching  of Header Search  ==========
            var Columns_Header = SS_Header[0].columns;
            for (var j = 0; j < Columns_Header.length; j++) {
                CIH[Columns_Header[j].label] = Columns_Header[j];
            }
            //============= Get Colums Index for Label Matching  of Header Search  ==========

            for (var i = 0; SS_Header != null && i < SS_Header.length; i++) {

                var key_Pallet_No = (SS_Header[i].getValue(CIH.Pallet_internalid));
                var key_Lot_No = (SS_Header[i].getValue(CIH.Lot_No));
                var key = key_Pallet_No + '_' + key_Lot_No;
                log.debug('key', key)


                if (!Header_obj[key]) {

                    Header_obj[key] = new Object();
                    for (var label in CIH) {
                        //Header_obj[key] = SS_Header[i];
                        // Header_obj[key][CIH[label]].value = (SS_Header[i].getValue(CIH[label]));
                        // Header_obj[key][CIH[label]].text = (SS_Header[i].getText(CIH[label]));
                        if (label.indexOf(' ') == -1) {
                            var txt = label.slice(0, 3);
                            if (txt != 'Txt' && txt != 'txt') {
                                Header_obj[key][label] = SS_Header[i].getValue(CIH[label]);
                            } else {
                                Header_obj[key][label] = SS_Header[i].getText(CIH[label]);
                            }//log.debug({ title: 'Header_obj['+key+'].'+label, details:  Header_obj[key][label] });
                        }
                    }

                    if (!!Header_obj[key].Comp_Internalid && CompID_arr.indexOf(Header_obj[key].Comp_Internalid) == -1) {
                        CompID_arr.push(Header_obj[key].Comp_Internalid)
                    }

                    if (!!Header_obj[key].PO_Ref && POInternalID_arr.indexOf(Header_obj[key].PO_Ref) == -1) {
                        POInternalID_arr.push(Header_obj[key].PO_Ref);
                    }

                    Doc_No_Name = (!!CIH.Doc_No) ? (SS_Header[0].getValue(CIH.Doc_No)) : mssg;
                    if (i == SS_Header.length - 1 && SS_Header.length > 1) {
                        Doc_No_Name += "-";
                        Doc_No_Name += (!!CIH.Doc_No) ? (SS_Header[i].getValue(CIH.Doc_No)) : mssg;
                    }

                }//==if(!Header_obj[key]){-------------------

            }//===for (var i = 0; SS_Header != null && i < SS_Header.length; i++) {

        }// if (!!SS_Header && SS_Header.length > 0) {

        //log.debug({ title: 'POInternalID_arr length = '+ POInternalID_arr.length, details: POInternalID_arr });
        //===========================================================================================
        //
        // var CIRef = [];
        // var SS_filterPL = [];
        // if(filter_PO_Arr.length != 0){
        //    SS_filterPL.push(search.createFilter({name: 'custrecord_twms_pl_palletnumber',join: 'CUSTRECORD_TWMS_PL_SHIPMENTPLAN', operator: 'is', values: filter_PO_Arr}));
        //    var SS_RefPO = libCode.loadSavedSearch('customrecord_thl_lcm_shipmentplan', SS_RefPOID, SS_filterPL, SS_Column);
        //    log.debug('SS_RefPO length = '+ SS_RefPO.length, SS_RefPO)
        //    if(!!SS_RefPO && SS_RefPO.length > 0){
        //       var Columns_Ref =  SS_RefPO[0].columns;
        //       for (var j = 0; j < Columns_Ref.length; j++) {
        //          CIRef[Columns_Ref[j].label] = Columns_Ref[j];
        //
        //       }//log.debug('CIRef',CIRef )
        //          for(var i = 0;SS_RefPO != null && i < SS_RefPO.length; i++){
        //             var Internal_ID_PO = nvl(SS_RefPO[i].getValue(CIRef.Internal_ID_PO))
        //             var Pallet_No = nvl(SS_RefPO[i].getValue(CIRef.Pallet_No))
        //             var Lot_Number = nvl(SS_RefPO[i].getValue(CIRef.Lot_Number))
        //             var Pallet_Lot_No = Pallet_No+'_'+Lot_Number;
        //
        //             if(!PO_ref_PL_obj[Pallet_Lot_No]){
        //                PO_ref_PL_obj[Pallet_Lot_No] = {
        //                   Internal_ID_PO : Internal_ID_PO
        //                }
        //             }
        //
        //             if(POInternalID_arr.indexOf(Internal_ID_PO) == -1){
        //                POInternalID_arr.push(Internal_ID_PO);
        //             }
        //          }
        //
        //    }
        // }

        //===========================================================================================

        //log.debug({ title: 'PO_ref_PL_obj', details: PO_ref_PL_obj });

        var CIHD2 = [];
        var PO_data_Obj = {};
        //สร้าง filter เปล่า
        var filterPO = [];
        log.debug('POInternalID_arr', POInternalID_arr)
        if (!!POInternalID_arr && POInternalID_arr.length > 0) {
            filterPO.push(search.createFilter({
                name: 'appliedtotransaction',
                join: 'transaction',
                operator: 'anyof',
                values: POInternalID_arr
            }));
            var SS_Header2 = libCode.loadSavedSearch(null, SS_HeaderID2, filterPO, SS_Column);
            if (!!SS_Header2 && SS_Header2.length > 0) {
                var Columns_HD2 = SS_Header2[0].columns;
                for (var j = 0; j < Columns_HD2.length; j++) {
                    CIHD2[Columns_HD2[j].label] = Columns_HD2[j];
                }
                //log.debug({ title: 'CIHD2', details: CIHD2 });
                for (var i = 0; SS_Header2 != null && i < SS_Header2.length; i++) {
                    var PO_No = nvl(SS_Header2[i].getValue(CIHD2.PO_No))
                    // var Item_Name = nvl(SS_Header2[i].getValue(CIHD2.Item_Name))
                    // var Item_Code = nvl(SS_Header2[i].getValue(CIHD2.Item_Code))
                    // var Receive_Date = nvl(SS_Header2[i].getValue(CIHD2.Receive_Date))
                    // var Lot_No = nvl(SS_Header2[i].getValue(CIHD2.Lot_No))
                    var MFG_Date = nvl(SS_Header2[i].getValue(CIHD2.MFG_Date))
                    var EXP_Date = nvl(SS_Header2[i].getValue(CIHD2.EXP_Date))
                    // var Quantity = nvl(SS_Header2[i].getValue(CIHD2.Quantity))
                    // var Units = nvl(SS_Header2[i].getValue(CIHD2.Units))
                    // var LCM_No = nvl(SS_Header2[i].getValue(CIHD2.LCM_No))
                    // var IR_No = nvl(SS_Header2[i].getValue(CIHD2.IR_No))
                    //var Vendor_Name = nvl(SS_Header2[i].getValue(CIHD2.Vendor_Name)) ไม่ได้ใช้

                    if (!PO_data_Obj[PO_No]) {
                        PO_data_Obj[PO_No] = {

                            MFG_Date: MFG_Date,
                            EXP_Date: EXP_Date,
                        }
                    }
                }
            }
        }
        //log.debug({ title: 'PO_data_Obj', details: PO_data_Obj });

        //===========================================================================================

        //  var CIHD3 = [];
        //  var filterPO3 = [];
        //  if(!!POInternalID_arr) {
        //      filterPO3.push(search.createFilter({name: 'internalid',join: null, operator: 'anyof', values: POInternalID_arr}));
        //      var SS_Header3 = libCode.loadSavedSearch(null, SS_HeaderID3, filterPO3, SS_Column);  //PFTS_Pallet Tag 3
        //      log.debug({ title: 'SS_Header3', details: SS_Header3 });
        //      if(!!SS_Header3 && SS_Header3.length > 0){
        //          var Columns_HD3 =  SS_Header3[0].columns;
        //          for (var j = 0; j < Columns_HD3.length; j++) {
        //              CIHD3[Columns_HD3[j].label] = Columns_HD3[j];
        //           }
        //          //log.debug({ title: 'CIHD3', details: CIHD3 });
        //         var PO_internalid = nvl(SS_Header3[0].getValue(CIHD3.internalid))
        //         var Vendor_Name = nvl(SS_Header3[0].getText(CIHD3.Vendor_Name))
        //         if(!!PO_data_Obj[PO_internalid]){
        //            PO_data_Obj[PO_internalid].Vendor_Name = Vendor_Name;
        //         }
        //      }
        //  }
        //  //log.debug({ title: 'Vendor_Name', details: Vendor_Name });
        // log.debug({ title: 'PO_data_Obj', details: PO_data_Obj });

        //===========================================================================================
        var filter = [];
        //var SS_PalletPF = libCode.loadSavedSearch("customrecord_pallettagprintform", SS_PalletPF_ID, filter, SS_Column);//PFTS_Custom Pallet Tag Print Form
        // ฟิกไว้ก่อน  เดี๋ยวค่อยเปลี่ยนเงื่อนไข
        //log.debug({ title: 'SS_PalletPF', details: SS_PalletPF });

        var EFF_Date = ''//SS_PalletPF[0].getValue('custrecord_effdate');
        var Doc_Num_ID = ''//SS_PalletPF[0].getValue('custrecord_documentnumber');
        var Revised = ''//SS_PalletPF[0].getValue('custrecord_revised');

        //===========================================================================================
        var Comp_Obj = {};
        var SS_FiltersComp = new Array();
        if (CompID_arr.length != 0) {
            SS_FiltersComp.push(search.createFilter({name: 'id', join: null, operator: 'is', values: CompID_arr}));
        }
        var SS_Company = ''//libCode.loadSavedSearch('customrecord_thl_combranch_address', SS_CompanyID, SS_FiltersComp, SS_Column);
        // log.debug({ title: 'SS_Company', details: SS_Company });
        var CIComp = new Array();
        if (!!SS_Company && SS_Company.length > 0) {

            var Columns_Comp = SS_Company[0].columns;
            for (var j = 0; j < Columns_Comp.length; j++) {
                CIComp[Columns_Comp[j].label] = Columns_Comp[j];
            }
            for (var i = 0; SS_Company != null && i < SS_Company.length; i++) {
                var Comp_ID = nvl(SS_Company[i].getValue(CIComp.Comp_ID))
                var Comp_Logo = nvl(SS_Company[i].getValue(CIComp.Comp_Logo))//text
                var Comp_Name = nvl(SS_Company[i].getValue(CIComp.Comp_Name))

                if (!Comp_Obj[Comp_ID]) {
                    Comp_Obj[Comp_ID] = {
                        Comp_Logo: Comp_Logo,
                        Comp_Name: Comp_Name,
                    }
                }
            }
        }
        //log.debug('Comp_Obj',Comp_Obj)

        // #####################################################################################################################
        // ===== Get Data For Header ========
        // #####################################################################################################################

        // #####################################################################################################################
        //============== Load Data End ==================
        // #####################################################################################################################


        // ################################################################################################
        // ===== Header
        // ################################################################################################
        // #####################################################################################################################
        // #####################################################################################################################
        //============== Data Mapping Section ==================
        // #####################################################################################################################

        for (var nlid in Header_obj) {
            //log.debug('nlid',nlid)
            recordObj = new Object();

            for (var label in CIH) {

                if (label.indexOf(' ') == -1) {
                    if (label != 'Print' && label != 'Print_PDF') {
                        if (Header_obj[nlid][label] != true) {
                            recordObj[label] = thlLib.escapeXML(Header_obj[nlid][label]);
                        } else {
                            recordObj[label] = Header_obj[nlid][label];
                        }
                    }
                }
            }
            // #####################################################################################################################
            //============== Header Section Start ==================
            // #####################################################################################################################
            // ==========================================================================================
            // ====================== Company Information ===============================================
            if (!!Comp_Obj[Header_obj[nlid].Comp_Internalid]) {
                var Comp_Logo = Comp_Obj[Header_obj[nlid].Comp_Internalid].Comp_Logo;
                Comp_Logo = thlLib.FT_ImageObj(Comp_Logo);
                var imgWidth = 10;
                var imgHeight = 10;
                recordObj["Comp_Logo"] = '<img src="' + thlLib.escapeXML(Comp_Logo.url) + '" width="' + imgWidth + 'mm" height="' + imgHeight + 'mm" />';
            }
            // log.debug('printsize 2', printsize)
            if (printsize == 'A') {
                recordObj["printwidth"] = '45mm 15mm';
                // recordObj["printheight"] = '15mm' ;
            } else {
                recordObj["printwidth"] = '80mm 30mm';
                // recordObj["printheight"] = '30mm' ;
            }

            recordObj["PrintSize"] = printsize;


            // ====================== Company Information ===============================================
            // ==========================================================================================
            // ====================== Document Information ==============================================
            //log.debug({title:'Header_obj [nlid] = ' +nlid ,details:Header_obj[nlid]})
            recordObj["Pallet_No"] = Header_obj[nlid].Pallet_No;
            if (!!Header_obj[nlid].Pallet_No) {
                recordObj["Barcode"] = '<barcode codetype="code-128" showtext="false" height="22mm" width="90mm" value= "' + Header_obj[nlid].Pallet_No + '"/>'
            }
            //log.debug('Header_obj[nlid].Vendor_Name', Header_obj[nlid].Vendor_Name)
            if (!!Header_obj[nlid].Item_Code) {
                recordObj["Barcode_Item"] = '<barcode codetype="code-128" showtext="true" height="10mm" width="45mm" value= "' + Header_obj[nlid].Item_Code + '"/>'
            }

            if (!!Header_obj[nlid].Lot_No) {
                recordObj["Barcode_Lot"] = '<barcode codetype="code-128" showtext="true" height="10mm" width="45mm" value= "' + Header_obj[nlid].Lot_No + '"/>'
            }

            recordObj["Lot_No"] = thlLib.escapeXML(Header_obj[nlid].Lot_No);
            recordObj["Item_Code"] = thlLib.escapeXML(Header_obj[nlid].Item_Code);
            recordObj["Quantity"] = Header_obj[nlid].QTY;
            recordObj["Item_Name"] = thlLib.escapeXML(Header_obj[nlid].ItemName);
            recordObj["Units"] = thlLib.escapeXML(Header_obj[nlid].Units);
            recordObj["Vendor_Name"] = thlLib.escapeXML(Header_obj[nlid].Vendor_Name);
            recordObj["IR_No"] = thlLib.escapeXML(Header_obj[nlid].ItemReceipt);
            recordObj["Receive_Date"] = thlLib.escapeXML(Header_obj[nlid].Receive_Date);
            recordObj["FDA_NO"] = thlLib.escapeXML(Header_obj[nlid].FDA_No);
            recordObj["Temperature"] = thlLib.escapeXML(Header_obj[nlid].temperature);
            recordObj["EXP_Date"] = thlLib.escapeXML(Header_obj[nlid].EXP_Date);
            recordObj["MFG_Date"] = thlLib.escapeXML(Header_obj[nlid].MFG_Date);
            recordObj["Tempt"] = Header_obj[nlid].Tempt;
            recordObj["Donor"] = Header_obj[nlid].Donor;
            recordObj["Expirationdate"] = Header_obj[nlid].Expirationdate;
            // recordObj["Tempt"]    = thlLib.escapeXML(Header_obj[nlid].MFG_Date);


            /* if(!!PO_data_Obj[Header_obj[nlid].PO_Ref]){
                recordObj["EXP_Date"]    = thlLib.escapeXML(PO_data_Obj[Header_obj[nlid].PO_Ref].EXP_Date);
                recordObj["MFG_Date"]    = thlLib.escapeXML(PO_data_Obj[Header_obj[nlid].PO_Ref].MFG_Date);
             }*/

            recordObj["EFF_Date"] = thlLib.escapeXML(EFF_Date);
            recordObj["Revised"] = thlLib.escapeXML(Revised);
            recordObj["Doc_Num_ID"] = thlLib.escapeXML(Doc_Num_ID);
            //-------------------------------------------------------------------------------------------------------------------------
            // var PL_Lot_Num = Header_obj[nlid].Pallet_No + '_' + Header_obj[nlid].Lot_No;
            //
            // if(!!PO_ref_PL_obj[PL_Lot_Num]){
            //    log.debug('PO_ref_PL_obj[PL_Lot_Num]'  , PO_ref_PL_obj[PL_Lot_Num])
            //
            //    if(!!PO_data_Obj[PO_ref_PL_obj[PL_Lot_Num].Internal_ID_PO]){
            //       var data_obj = PO_data_Obj[PO_ref_PL_obj[PL_Lot_Num].Internal_ID_PO];
            //       recordObj["Item_Code"]      = data_obj.Item_Code;
            //       recordObj["Vendor_Name"]    = data_obj.Vendor_Name;
            //       recordObj["Quantity"]       = data_obj.Quantity;
            //       recordObj["Item_Name"]      = data_obj.Item_Name;
            //       recordObj["Units"]          = data_obj.Units;
            //       recordObj["EXP_Date"]       = data_obj.EXP_Date;
            //       recordObj["MFG_Date"]       = data_obj.MFG_Date;
            //       recordObj["IR_No"]          = data_obj.IR_No;
            //       recordObj["Receive_Date"]   = data_obj.Receive_Date;
            //    }
            // }

            // ====================== Document Information ==============================================
            // ==========================================================================================


            // ==========================================================================================
            // ====================== Get Body (ดึงข้อมูล) =========================================
            metaObj["author"] = thlLib.escapeXML(Header_obj[nlid].Doc_CreatedBy);
            recordObj["Doc_PrintDate"] = thlLib.escapeXML(dateNow);
            recordObj["userName"] = thlLib.escapeXML(userName);


            //============== Header Section End ==================
            // ####################################################################################################################

            var qtycheck = Number(Header_obj[nlid].QTY);

            log.debug('Header_obj[nlid]', Header_obj[nlid])

            if (qtycheck > 0) {
                for (var count = 1; count <= qtycheck; count++) {
                    GROUPArr.push(recordObj);
                }
            }

        }//===for (var nlid in Header_obj) {

    } else { //if(!!recid){   if No internal id
        recordObj.printwidth = "45mm 15mm"
        GROUPArr.push(recordObj);
        recordObj = new Object();
        // ************************************************************************************************
        // ************************************************************************************************
    } //if(!!recid){

    // ################################################################################################
    //log.debug({title: 'GROUPArr' + GROUPArr.length, details: GROUPArr.length});
    //###################################################################################
    //========================== Page Management ========================================
    //###################################################################################
    //var GROUPArr = new Array();
    //var PAGEArr = new Array();
    log.debug("GROUPArr.length", GROUPArr.length);
    log.debug("GROUPArr", GROUPArr);
    log.debug("Header_obj", Header_obj);
    if (GROUPArr.length > 0) {

        var pdfObj = {
            FORM: GROUPArr,
            COPY: [{'Doc_NameTH': ' (ต้นฉบับ)', 'Doc_NameENG': ' (Original)'},]
        };

    } else {
        var pdfObj = {
            FORM: [{watermark: 'No Transaction (Group length = 0)', printwidth: '45mm 15mm'}],
            COPY: [{'Doc_NameTH': ' (ต้นฉบับ)', 'Doc_NameEng': ' (Original)'},]
        };
    }
    //###################################################################################
    //========================== Page Management ========================================
    //###################################################################################

    //###################################################################################
    //###################################################################################

    // log.debug({title: 'pdfObj ' + pages.length, details: pdfObj});

    var renderer = render.create();
    renderer.templateContent = fileObj.getContents();
    renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "metaObj",
        data: metaObj
    });

    renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "pdf",
        data: pdfObj
    });

    if (params.text == 'T') {
        newfile = file.create({
            name: "Purchase Order" + '.txt', // + recObj.getValue('tranid') + '.txt',
            fileType: file.Type.PLAINTEXT,
            contents: renderer.renderAsString(),
            description: 'This is a plain text file.',
            encoding: file.Encoding.UTF8,
            isOnline: true
        });
        response.writeFile(newfile, true);

    } else if (params.html == 'T') {
        newfile = file.create({
            name: "Purchase Order" + '.html', //+ recObj.getValue('tranid') + '.html',
            fileType: file.Type.HTMLDOC,
            contents: renderer.renderAsString(),
            description: 'This is a plain text file.',
            encoding: file.Encoding.UTF8,
            isOnline: true
        });
        response.writeFile(newfile, true);

    } else if (params.isSaveFile == 'T') {
        // ################################################################################################
        // =====
        // ################################################################################################
        var record_ID = '';
        record_ID = recid.toString();
        // log.debug({title: 'Doc_No_Name ' , details: Doc_No_Name});
        newfile = renderer.renderAsPdf();
        var fileinfo = thlLib.printOutFile(newfile, folder_printout, metaObj["title"], Doc_No_Name);
        // var fileinfo = {id:9553};
        log.debug({title: 'fileinfo ', details: fileinfo});
        if (!!params.stampField) {
            var submitObj = {};
            submitObj[params.stampField] = fileinfo;
            record.submitFields({
                type: recType,
                id: record_ID,
                values: submitObj
            });
        }
        if (showpdf == 'T') {
            response.writeFile(newfile, true);
        }
        return fileinfo;

    } else {
        newfile = renderer.renderAsPdf();
        response.writeFile(newfile, true);
    }
}

// ################################################################################################
// ################################################################################################
// ========== Number Function
// ################################################################################################
// ################################################################################################

//==========================================================================================================================
function Isnum(num) {
    if (!!num) {
        return Number(num);
    } else {
        return 0;
    }
}

//==========================================================================================================================
function nvl(input) {
    if (input != null) return input;
    return '';
}

//==========================================================================================================================
function removeNone(input) {
    if (!!input) {
        input = input.replace('- None -', '')
    } else {
        input = '';
    }
    //if (input != '- None -') return input;
    return input;
}

//==========================================================================================================================


