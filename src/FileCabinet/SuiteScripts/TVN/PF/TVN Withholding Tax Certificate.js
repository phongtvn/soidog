/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * 
 * @summary Create print form Withholding Tax Certificate
 * 
 * @author Kamthorn [27-06-2022] <kamthorn@teibto.com>
 *
 * @version 1
 * @requires Libraries Code.js
 *
 */

var record, render, file, format, runtime, config, search, xml, libCode, thlLib;

define([ 'N/config', 'N/file', 'N/format', 'N/record', 'N/render', 'N/runtime', 'N/search', 'N/xml', '../../lib/Libraries Code 2.0.220622.js', '../../lib/THL Libraries For PF.js', 'N/url'],
/**
 * @param {config} config
 * @param {file} file
 * @param {format} format
 * @param {record} record
 * @param {render} render
 * @param {runtime} runtime
 * @param {search} search
 * @param {xml} xml
 * @param {url} url
 */
function(_config, _file, _format, _record, _render, _runtime, _search, _xml, _libCode, _thlLib, _url) {
    config = _config;
    file = _file;
    record = _record;
    render = _render;
    runtime = _runtime;
    search = _search;
    xml = _xml;
    format = _format;
    libCode = _libCode;
    thlLib = _thlLib;
    url = _url;

    return {
        onRequest : OnRequest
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
    // ==================== Define Default Variable
    request = context.request;
    response = context.response;
    // ============================================
    // ################################################################################################
    // ===== Define Variable
    // ################################################################################################
    // --- Request Parameter
    var params = request.parameters;
    var recId = params.recid;
    var recType = params.rectype;
    var WHT_setup_id = params.wht_setup_id;

    // --- Temporary
    var fileObj = null;
    var pdf = new Array();
    var recObj = null;
    var companyObj = null;
    var subsidiaryId = null;
    var subsidiaryObj = null;
    var metaObj = new Object();
    var recordObj = new Object();
    var sumSubtotal = 0;
    var sumOrderDiscount = 0;
    var sumVat = 0;
    var sumTotal = 0;
    var sumCash = 0;
    var sumChange = 0;
    var newfile = null;
    var show_pnd54 = false;
    var show_signature_nonposting = false;
    var show_date_nonposting = false;
    var gl_posting = true;
    

    log.error({ title:'WHT_setup_id', details: WHT_setup_id });

    if(!!WHT_setup_id){

        // ################################################################################################
        // ===== Get Data THL Withholding Tax Setup
        // ################################################################################################
        var wht_setup = search.lookupFields({ type: 'customrecord_thl_withholdingtaxsetup', id: WHT_setup_id, columns: ['custrecord_whtset_defaultnewprint_pnd54', 'custrecord_whtset_showsignonnonposting', 'custrecord_whtset_showdateonnonposting'] });

        log.error({ title:'WHT_setup_obj', details: wht_setup['custrecord_whtset_defaultnewprint_pnd54'] });

        show_pnd54 = wht_setup['custrecord_whtset_defaultnewprint_pnd54'];
        show_signature_nonposting = wht_setup['custrecord_whtset_showsignonnonposting'];
        show_date_nonposting = wht_setup['custrecord_whtset_showdateonnonposting'];
    }

    log.error({ title:'show_pnd54', details: show_pnd54 });
    

    fileObj = file.load({
        id : 1995 // "./THL Withholding Tax Certificate.html"
    });


    
    var Filters = new Array();
    var Column = new Array();

    var wh_detail = new Array();
    var arr_wh_no = new Array();
    var arr_wh_data = new Array();
    var arr_wh_index = new Array();
    
    var P = 0;
    var index = 0;
    var ssItemList = new Array();

    var whtCertData = {};

    var wht_nameList = ['รางวัล ส่วนลดหรือประโยชน์ใด ๆ เนื่องจากการส่งเสริมการขาย', 'รางวัลในการประกวด', 'การแข่งขัน', 'การชิงโชค', 'ค่าแสดงของนักแสดงสาธารณะ', 'ค่าจ้างทำของ', 'ค่าโฆษณา', 'ค่าเช่า', 'ค่าขนส่ง', 'ค่าบริการ', 'ค่าเบี้ยประกันวินาศภัย', 'ฯลฯ'];

    
    Filters.push(search.createFilter({ name: 'custrecord_whtpay_parenttransaction', join: null, operator: 'is', values: recId }));
    var ssItemList = libCode.loadSavedSearch('customrecord_thl_whtpayable', 'customsearch_thl_whtpayableprintda', Filters, Column);

    // log.error({
    //  title : "ssItemList",
    //  details : ssItemList.length
    // })


    var companyInfo = {};


    var none_wht_count = 1;
    for (var i = 0; ssItemList != null && i < ssItemList.length; i++) {
        var c_cols = ssItemList[i].columns;

        var whtDocNo = nvl(ssItemList[i].getValue({name: "custrecord_whtpay_withholdingtaxno" , join: null , summary: "GROUP" }));
        // if(whtDocNo == '- None -'){
        //     whtDocNo += none_wht_count;
        //     none_wht_count++;
        // } 
        var vendorName = nvl(ssItemList[i].getValue({name: "custrecord_whtpay_vendorname" , join: null , summary: "GROUP"}));
        var vendorTaxId = nvl(ssItemList[i].getValue({name: "custrecord_whtpay_vendortaxid" , join: null , summary: "GROUP"}));
        var vendorAdd = nvl(ssItemList[i].getValue({name: "custrecord_whtpay_vendoraddress" , join: null , summary: "MAX"}));
        var seqInList = nvl(ssItemList[i].getValue({name: "custrecord_whtpay_fillingno" , join: null , summary: "GROUP"}));
        if(seqInList == '- None -')seqInList = '';
        var pndType = nvl(ssItemList[i].getValue({name: "custrecord_whtpay_pndtype" , join: null , summary: "GROUP"})); // Pnd 1, 2, 3,53,54
        var whtCondition = nvl(ssItemList[i].getValue({name: "custrecord_whtpay_conditon" , join: null , summary: "GROUP"}));
        var whtCategory = nvl(ssItemList[i].getValue({name: "custrecord_whtname_whtcategory", join: "CUSTRECORD_WHTPAY_WITHHOLDINGTAXNAME" , summary: "GROUP"}));
        var whtDate = nvl(ssItemList[i].getValue({name: "custrecord_whtpay_withholdingtaxdate" , join: null , summary: "GROUP"}));
        var baseAmt = nvl(ssItemList[i].getValue({name: "custrecord_whtpay_baseamountthb" , join: null , summary: "SUM"}));
        var whtAmt = nvl(ssItemList[i].getValue({name: "custrecord_whtpay_taxamountthb" , join: null , summary: "SUM"})); 
        var whtName = nvl(ssItemList[i].getText({name: "custrecord_whtpay_withholdingtaxname" , join: null , summary: "GROUP"})); // service, rental etc.
        var whtName_under_line = nvl(ssItemList[i].getText({name: "custrecord_whtname_underlinein" , join: 'CUSTRECORD_WHTPAY_WITHHOLDINGTAXNAME' , summary: "GROUP"}));
        // var doc_ref_no = nvl(ssItemList[i].getValue(c_cols[14]));
        var doc_ref_no = '100'
        
        // 15 doc no
        var no_wht = nvl(ssItemList[i].getValue(c_cols[21]));

        var comTaxId = nvl(ssItemList[i].getValue({name: "custrecord_cba_vatregistrationno", join: "CUSTRECORD_WHTPAY_COMPANYBRANCHADDRESS" , summary: "GROUP"}));
        var comLegalName = nvl(ssItemList[i].getValue({name: "custrecord_cba_companyname", join: "CUSTRECORD_WHTPAY_COMPANYBRANCHADDRESS" , summary: "GROUP"}));

        var comAddress = nvl(ssItemList[i].getValue({name: "custrecord_cba_address", join: "CUSTRECORD_WHTPAY_COMPANYBRANCHADDRESS" , summary: "GROUP"}));
        var comBrachId = nvl(ssItemList[i].getValue({name: "custrecord_cba_branchno", join: "CUSTRECORD_WHTPAY_COMPANYBRANCHADDRESS" , summary: "GROUP"}));
        var comBranchName = nvl(ssItemList[i].getValue({name: "custrecord_cba_branchname", join: "CUSTRECORD_WHTPAY_COMPANYBRANCHADDRESS" , summary: "GROUP"}));
        var comBranchAddress = nvl(ssItemList[i].getValue({name: "custrecord_cba_address", join: "CUSTRECORD_WHTPAY_COMPANYBRANCHADDRESS" , summary: "GROUP"}));
        // log.error({
        //  title: 'comBranchAddress',
        //  details: comBranchAddress
        // })

        var comsignatureimage = nvl(ssItemList[i].getValue({name: "custrecord_cbs_signatureimage", join: "CUSTRECORD_WHTPAY_COMPANYBRANCHSIGNATURE" , summary: "GROUP"}));
        
        

        gl_posting = ssItemList[i].getValue({name: "posting" , join: 'CUSTRECORD_WHTPAY_PARENTTRANSACTION' , summary: "GROUP" });


        if (pndType == '') continue;
        
        wh_detail.push({
            amount: whtAmt,
            taxbase: baseAmt,
            whtype: whtCategory, // ประเภทเงินได้ 1-15
            whname: whtName, // ประเภทเงินได้ ค่าบริการ ค่าขนส่ง
            whdate: whtDate, 
        });

        //ข้อมูลตรงส่วนหัว
        P = arr_wh_no.indexOf(whtDocNo);
        if (P == -1) {
            arr_wh_no.push(whtDocNo);
            arr_wh_index.push(index);
            arr_wh_data.push({ 
                type: pndType, 
                taxid: vendorTaxId, 
                name: vendorName, 
                address: vendorAdd, 
                whtype: pndType, 
                payertype: whtCondition, 
                no_wht: no_wht,
                comTaxId : comTaxId,
                comLegalName : comLegalName,
                comAddress : comAddress,
                comBrachId : comBrachId,
                comBranchName : comBranchName,
                comBranchAddress : comBranchAddress,
             });
        } else {
            arr_wh_index[P] += ',' + index;
        }
        index++;


        if(!whtCertData[whtDocNo + '|' + doc_ref_no]){
            whtCertData[whtDocNo + '|' + doc_ref_no] = {
                "HEADER" : {
                    "WHTInfo" : {
                        "whtDocNo" : whtDocNo,
                        "seqInList" : seqInList,
                        "pndType" : pndType,
                        "whtCondition" : whtCondition,
                        "whtBaseAmountSum" : 0,
                        "whtAmountSum" : 0,

                    },
                    "VendorInfo" : {
                        "vendorName": vendorName,
                        "vendorTaxId": vendorTaxId,
                        "vendorAdd": vendorAdd.replace(/รหัสไปรษณีย์/, ''),
                    },
                    "CopanyInfo" : {
                        "comLegalName":comLegalName,
                        "comTaxId":comTaxId,
                        "comAddress":comAddress,
                        "comsignatureimage":comsignatureimage,
                    }
                },
                "CATEGORY" : {}
            }
        }

        if(!whtCertData[whtDocNo + '|' + doc_ref_no].CATEGORY[whtCategory]){
            whtCertData[whtDocNo + '|' + doc_ref_no].CATEGORY[whtCategory] = [];
        }
        
        whtCertData[whtDocNo + '|' + doc_ref_no].CATEGORY[whtCategory].push({
            "whtDate": whtDate,
            "baseAmt": baseAmt,
            "whtAmt": whtAmt,
            "whtName":whtName,
            "whtName_under_line":whtName_under_line

        });

        whtCertData[whtDocNo + '|' + doc_ref_no].HEADER.WHTInfo.whtBaseAmountSum += Number(baseAmt);
        whtCertData[whtDocNo + '|' + doc_ref_no].HEADER.WHTInfo.whtAmountSum += Number(whtAmt);

    }

    if(ssItemList.length == 0){
        whtCertData[whtDocNo + '|' + doc_ref_no] = {
            "HEADER" : {
                "WHTInfo" : {
                    "whtDocNo" : '',
                    "seqInList" : '',
                    "pndType" : '',
                    "whtCondition" : '',
                    "whtBaseAmountSum" : '',
                    "whtAmountSum" : '',

                },
                "VendorInfo" : {
                    "vendorName": '',
                    "vendorTaxId": '',
                    "vendorAdd": '',
                },
                "CopanyInfo" : {
                    "comLegalName": '',
                    "comTaxId": '',
                    "comAddress": '',
                    "comsignatureimage": '',
                }
            },
            "CATEGORY" : {
                '1' : [
                    {
                        "whtDate": '',
                        "baseAmt": '',
                        "whtAmt": '',
                        "whtName": ''
                    }
                ]
            }   
        }
    }
    var pdf_page = [];

    pdf_page.push('<?xml version="1.0"?>');
    pdf_page.push('<!DOCTYPE pdf PUBLIC "-//big.faceless.org//report" "report-1.1.dtd">');
    pdf_page.push('<pdfset>');
    

    // ################################################################################################
    // ===== Load Pictures & Fonts
    // ################################################################################################
    var signatuer_obj = new Object();

    // var font_Regular = xml.escape({ xmlText : file.load({ id: '../../lib/TH_Sarabun.ttf' }).url });
    // var font_Bold = xml.escape({ xmlText : file.load({ id: '../../lib/TH_Sarabun_Bold.ttf' }).url });
    // var font_Italic = xml.escape({ xmlText : file.load({ id: '../../lib/TH_Sarabun_Italic.ttf' }).url });
    // var font_BoldItalic = xml.escape({ xmlText : file.load({ id: '../../lib/TH_Sarabun_Bold_Italic.ttf' }).url });
    
    var font_Regular = xml.escape({ xmlText : file.load({ id: 720}).url });
    var font_Bold = xml.escape({ xmlText : file.load({ id:719 }).url });
    var font_Italic = xml.escape({ xmlText : file.load({ id:718}).url });
    var font_BoldItalic = xml.escape({ xmlText : file.load({ id: 717}).url });

    //var img_stamp_wht = file.load({ id: './stamp_wht_certificate.png' }).url;
    var img_stamp_wht = file.load({ id: 1991 }).url;
    var xml_STAMP_WHT = xml.escape({ xmlText: img_stamp_wht });

    var img_checked = file.load({ id: 593 }).url; //'./Checked.gif'
    var xml_WHT_CHECKBOX_CHECKED = xml.escape({ xmlText: img_checked });

    var img_notchecked = file.load({id: 588 }).url; //'./notChecked.jpg'
    var xml_WHT_CHECKBOX_NOT_CHECKED = xml.escape({ xmlText: img_notchecked });



    for(var curwhtDocNo in whtCertData){
        
        var info_html = fileObj.getContents();
        pdfXML = fileObj.getContents();
        var whtCertmapValue = {};
    // log.error({
    //  title: 'whtCertData',
    //  details: curwhtDocNo +'||'+ JSON.stringify(whtCertData[curwhtDocNo])
    // })
        // var mapValue = new Object();
        //mapValue['metaObj.title'] = PageTitle;
    
        
        // for (var c = 0; c < copy.length; c++) {
            whtCertmapValue["metaObj.author"] = 'แบบแสดงหนังสือรับรองการหักภาษี ณ ที่จ่าย';
            whtCertmapValue["metaObj.title"] = 'แบบแสดงหนังสือรับรองการหักภาษี ณ ที่จ่าย';
            whtCertmapValue["metaObj.subject"] = "แบบแสดงหนังสือรับรองการหักภาษี ณ ที่จ่าย";
            whtCertmapValue['nsfont.ThaiFont_Regular'] = font_Regular;
            whtCertmapValue['nsfont.ThaiFont_Bold'] = font_Bold;
            whtCertmapValue['nsfont.ThaiFont_Italic'] = font_Italic;
            whtCertmapValue['nsfont.ThaiFont_BoldItalic'] = font_BoldItalic;
    
    
            // whtCertmapValue['metaObj.title'] = PageTitle;
            whtCertmapValue["TaxDocNo"] = whtCertData[curwhtDocNo].HEADER.WHTInfo.whtDocNo;
    
            //CopanyInfo
            whtCertmapValue["XPID"] = whtCertData[curwhtDocNo].HEADER.CopanyInfo.comTaxId;
            whtCertmapValue["CompanyName"] = xml.escape({ xmlText : whtCertData[curwhtDocNo].HEADER.CopanyInfo.comLegalName });
            whtCertmapValue["XTAXID"] = whtCertData[curwhtDocNo].HEADER.CopanyInfo.comTaxId;
            whtCertmapValue["CompanyAddress"] = xml.escape({ xmlText : whtCertData[curwhtDocNo].HEADER.CopanyInfo.comAddress });

            var company_name = whtCertData[curwhtDocNo].HEADER.CopanyInfo.comLegalName;

            company_name = company_name.replace(/[ัิ-ู็-์]/g, '');

            if(company_name.length <= 62){
                whtCertmapValue['class_CompanyName'] = 'class="ST12 dash"';
            }else if(company_name.length > 62 && company_name.length <= 70){
                whtCertmapValue['class_CompanyName'] = 'class="ST11 dash"';
            }else if(company_name.length > 70){
                whtCertmapValue['class_CompanyName'] = 'class="ST10 dash"';
            }



            var companyTaxID = whtCertData[curwhtDocNo].HEADER.CopanyInfo.comTaxId;

            if(!!companyTaxID && companyTaxID.length > 0 && companyTaxID.length > 10){

                //==== ถ้าเลขเกิน 10 หลัก จะแสดง เลขประจำตัวผู้เสียภาษีอากร (13 หลัก)* =====//
                for(var x = 0; x < 13; x++){
                    if(!!companyTaxID[x]){
                        whtCertmapValue["comtaxid_" + (x+1)] = companyTaxID[x];
                    }else{
                        whtCertmapValue["comtaxid_" + (x+1)] = '';
                    }
                }

                //==== ถ้าเลขเกิน 10 หลัก จะไม่แสดง เลขประจำตัวผู้เสียภาษีอากร =====//
                for(var x = 0; x < 10; x++){
                    whtCertmapValue["XTAXID_" + (x+1)] = '';
                }

            }else if(!!companyTaxID && companyTaxID.length > 0 && companyTaxID.length <= 10){

                //==== ถ้าเลขไม่เกิน 10 หลัก จะไม่แสดง เลขประจำตัวผู้เสียภาษีอากร (13 หลัก)* =====//
                for(var x = 0; x < 13; x++){
                    whtCertmapValue["comtaxid_" + (x+1)] = '';
                }

                //==== ถ้าเลขไม่เกิน 10 หลัก จะแสดง เลขประจำตัวผู้เสียภาษีอากร =====//
                for(var x = 0; x < 10; x++){
                    if(!!companyTaxID[x]){
                        whtCertmapValue["XTAXID_" + (x+1)] = companyTaxID[x];
                    }else{
                        whtCertmapValue["XTAXID_" + (x+1)] = '';
                    }
                }

            }else{

                for(var x = 0; x < 13; x++){
                    whtCertmapValue["comtaxid_" + (x+1)] = '';
                }

                for(var x = 0; x < 10; x++){
                    whtCertmapValue["XTAXID_" + (x+1)] = '';
                }
            }

            

            var imgid = whtCertData[curwhtDocNo].HEADER.CopanyInfo.comsignatureimage;
            // log.error({
            //  title: 'imgid',
            //  details: imgid
            // })

            whtCertmapValue["signature"] = '';
            whtCertmapValue["signature_class"] = 'class="dash"';

            //============ กรณีที่ transaction เป็น Non Posting จะ Show ลายน้ำ ========//
            if(!!gl_posting) {
                whtCertmapValue["watermask"] = '';
            }else{
                whtCertmapValue["watermask"] = 'DRAFT';
            }

            if(!!imgid){

                whtCertmapValue["signature_class"] = '';
                
                var user = runtime.getCurrentUser();
                var empl_thainame = search.lookupFields({
                    type: search.Type.EMPLOYEE,
                    id: user.id,
                    columns: 'custentity_tvn_empl_thainame'
                }).custentity_tvn_empl_thainame
                
                log.debug('empl_thainame', empl_thainame)
                whtCertmapValue["signature_class"] = 'color="blue"';
                whtCertmapValue["signature"] = empl_thainame;
                
/*
                if(!signatuer_obj[imgid]){
                    var img_stamp = file.load({ id: imgid }).url;
                    // log.error({
                    //  title: 'img_stamp',
                    //  details: img_stamp.url
                    // })

                    var xml_WHT_CERT_SIGNATURE = xml.escape({ xmlText: img_stamp });

                    signatuer_obj[imgid] = {
                        img_id : imgid,
                        img_url : xml_WHT_CERT_SIGNATURE
                    };
                }
        
                whtCertmapValue["signature"] = '<img src="'+signatuer_obj[imgid].img_url+'" width="70px" height="30px" />';
                
 */

                //============ กรณีที่ transaction เป็น Non Posting & setup ไม่ติ๊ก show signature ========//
                if(!gl_posting && !show_signature_nonposting){
                    whtCertmapValue["signature_class"] = 'class="dash"';
                    whtCertmapValue["signature"] = '';
                }

            }
            

            whtCertmapValue["stamp_wht"] = '<img src="'+xml_STAMP_WHT+'" width="48px" height="50px" style="image-rendering: -webkit-optimize-contrast;" />';


            

            
            var vendorTaxID = whtCertData[curwhtDocNo].HEADER.VendorInfo.vendorTaxId;

            //VendorInfo
            whtCertmapValue["Vendor_XPID"] = whtCertData[curwhtDocNo].HEADER.VendorInfo.vendorTaxId;
            whtCertmapValue["Vendor_CompanyName"] = xml.escape({ xmlText : whtCertData[curwhtDocNo].HEADER.VendorInfo.vendorName });
            whtCertmapValue["Vendor_XTAXID"] = whtCertData[curwhtDocNo].HEADER.VendorInfo.vendorTaxId;
            whtCertmapValue["Vendor_CompanyAddress"] = xml.escape({ xmlText : whtCertData[curwhtDocNo].HEADER.VendorInfo.vendorAdd });

            var vendor_name = whtCertData[curwhtDocNo].HEADER.VendorInfo.vendorName;

            vendor_name = vendor_name.replace(/[ัิ-ู็-์]/g, '');

            if(vendor_name.length <= 62){
                whtCertmapValue['class_VendorName'] = 'class="ST12 dash"';
            }else if(vendor_name.length > 62 && vendor_name.length <= 70){
                whtCertmapValue['class_VendorName'] = 'class="ST11 dash"';
            }else if(vendor_name.length > 70){
                whtCertmapValue['class_VendorName'] = 'class="ST10 dash"';
            }



            if(!!vendorTaxID && vendorTaxID.length > 0 && vendorTaxID.length > 10){

                //==== ถ้าเลขเกิน 10 หลัก จะแสดง เลขประจำตัวผู้เสียภาษีอากร (13 หลัก)* =====//
                for(var x = 0; x < 13; x++){
                    if(!!vendorTaxID[x]){
                        whtCertmapValue["Vendor_XPID_" + (x+1)] = vendorTaxID[x];
                    }else{
                        whtCertmapValue["Vendor_XPID_" + (x+1)] = '';
                    }
                    
                }

                //==== ถ้าเลขเกิน 10 หลัก จะไม่แสดง เลขประจำตัวผู้เสียภาษีอากร =====//
                for(var x = 0; x < 10; x++){
                    whtCertmapValue["Vendor_XTAXID_" + (x+1)] = '';
                }


            }else if(!!vendorTaxID && vendorTaxID.length > 0 && vendorTaxID.length <= 10){

                //==== ถ้าเลขไม่เกิน 10 หลัก จะไม่แสดง เลขประจำตัวผู้เสียภาษีอากร (13 หลัก)* =====//
                for(var x = 0; x < 13; x++){
                    whtCertmapValue["Vendor_XPID_" + (x+1)] = '';
                }

                //==== ถ้าเลขไม่เกิน 10 หลัก จะแสดง เลขประจำตัวผู้เสียภาษีอากร =====//
                for(var x = 0; x < 10; x++){
                    if(!!vendorTaxID[x]){
                        whtCertmapValue["Vendor_XTAXID_" + (x+1)] = vendorTaxID[x];
                    }else{
                        whtCertmapValue["Vendor_XTAXID_" + (x+1)] = '';
                    }
                }

            }else{

                for(var x = 0; x < 13; x++){
                    whtCertmapValue["Vendor_XPID_" + (x+1)] = '';
                }

                for(var x = 0; x < 10; x++){
                    whtCertmapValue["Vendor_XTAXID_" + (x+1)] = '';
                }
            }


            

    
            
    

            whtCertmapValue["pay_sum"] = addComma(Number(whtCertData[curwhtDocNo].HEADER.WHTInfo.whtBaseAmountSum).toFixed(2));
            whtCertmapValue["tax_sum"] = addComma(Number(whtCertData[curwhtDocNo].HEADER.WHTInfo.whtAmountSum).toFixed(2));
            whtCertmapValue["Taxtext"] = thlLib.THBText(Number(whtCertData[curwhtDocNo].HEADER.WHTInfo.whtAmountSum));
    
            whtCertmapValue["order"] = whtCertData[curwhtDocNo].HEADER.WHTInfo.seqInList;

            if(show_pnd54 == true){

                log.error({ title:'1', details: 1 });
                whtCertmapValue["show_pnd54"] = 'style="visibility:none"';

            }else{

                log.error({ title:'2', details: 2 });
                whtCertmapValue["show_pnd54"] = 'style="visibility:hidden"';
            }
            

            for(var pnd = 1 ; pnd <= 8; pnd++){
                if(pnd == whtCertData[curwhtDocNo].HEADER.WHTInfo.pndType){
                    whtCertmapValue["pndtype_"+pnd] = '<img src="'+xml_WHT_CHECKBOX_CHECKED+'" width="15px" height="15px" />';
                }else{
                    whtCertmapValue["pndtype_"+pnd] = '<img src="'+xml_WHT_CHECKBOX_NOT_CHECKED+'" width="15px" height="15px" />';
    
                }
            }
    
            for(var condition = 1 ; condition <= 4; condition++){
                if(condition == whtCertData[curwhtDocNo].HEADER.WHTInfo.whtCondition){
                    whtCertmapValue["condition"+condition] = '<img src="'+xml_WHT_CHECKBOX_CHECKED+'" width="15px" height="15px" />';
                }else{
                    whtCertmapValue["condition"+condition] = '<img src="'+xml_WHT_CHECKBOX_NOT_CHECKED+'" width="15px" height="15px" />';
    
                }
            }
    
            for(var category = 1 ; category <= 17; category++){
                if(!!whtCertData[curwhtDocNo].CATEGORY[category]){
                    whtCertmapValue["dateissue"] = whtCertData[curwhtDocNo].CATEGORY[category][0].whtDate;

                    //============ กรณีที่ transaction เป็น Non Posting & setup ไม่ติ๊ก show date ========//
                    if(!gl_posting && !show_date_nonposting){
                        whtCertmapValue["dateissue"] = '';
                    }
    
                    if(category == 14){

                        var data_source_wht_nameList = new Object();
                        for(var cat_id = 1; cat_id <= whtCertData[curwhtDocNo].CATEGORY[category].length; cat_id++){
                            if(!!whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1]){

                                var check_index = wht_nameList.indexOf(whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].whtName_under_line);

                                if (check_index != -1 && !data_source_wht_nameList[check_index]) { //กรณีที่มีใน wht_nameList
                                    data_source_wht_nameList[check_index] = {
                                        'whtDate': whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].whtDate,
                                        'baseAmt': whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].baseAmt,
                                        'whtAmt': whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].whtAmt,
                                        'whtName': whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].whtName,
                                        'whtName_under_line': whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].whtName_under_line
                                    };
                                }

                                if (check_index == -1) { //กรณีที่ไม่มีใน wht_nameList
                                    var without_key = 'with_out_' + i;

                                    if(!data_source_wht_nameList[without_key]){
                                        data_source_wht_nameList[without_key] = {
                                            'whtDate': whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].whtDate,
                                            'baseAmt': whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].baseAmt,
                                            'whtAmt': whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].whtAmt,
                                            'whtName': whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].whtName,
                                            'whtName_under_line': whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].whtName_under_line
                                        };
                                    }
                                }
                            }

                        }

                        //=========== เรียงลำดับการแสดง ตาม wht_nameList ==========//
                        var sortedKeys = Object.keys(data_source_wht_nameList).sort();
                        


                        for(var cat_id = 1; cat_id <= 3; cat_id++){

                            var getKey = sortedKeys[cat_id-1]; //get index ที่ sort ตาม wht_nameList แล้ว

                            if(!!getKey){
                                whtCertmapValue["date_"+category +"_"+cat_id] = data_source_wht_nameList[getKey].whtDate;
                                whtCertmapValue["pay_"+category +"_"+cat_id] = addComma(Number(data_source_wht_nameList[getKey].baseAmt).toFixed(2));
                                whtCertmapValue["tax_"+category +"_"+cat_id] = addComma(Number(data_source_wht_nameList[getKey].whtAmt).toFixed(2));
                                
                                if (wht_nameList.indexOf(data_source_wht_nameList[getKey].whtName_under_line) != -1) {
                                    info_html = info_html.replace(data_source_wht_nameList[getKey].whtName_under_line, '<u><b>' + data_source_wht_nameList[getKey].whtName_under_line + '</b></u>');

                                    log.error({ title:'whtName_under_line', details: data_source_wht_nameList[getKey].whtName_under_line });

                                }
                                
                           
                            }else{
                                whtCertmapValue["date_"+category +"_"+cat_id] = "&nbsp;";
                                whtCertmapValue["pay_"+category +"_"+cat_id] = "&nbsp;";
                                whtCertmapValue["tax_"+category +"_"+cat_id] = "&nbsp;";
                            }
                        }
                        
    
                    }else if(category == 15){
                        for(var cat_id = 1; cat_id <= 3; cat_id++){
                            if(!!whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1]){
                                whtCertmapValue["date_"+category +"_"+cat_id] = whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].whtDate;
                                whtCertmapValue["pay_"+category +"_"+cat_id] = addComma(Number(whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].baseAmt).toFixed(2));
                                whtCertmapValue["tax_"+category +"_"+cat_id] = addComma(Number(whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].whtAmt).toFixed(2));
                                whtCertmapValue["content_"+category+"_"+cat_id] = whtCertData[curwhtDocNo].CATEGORY[category][cat_id-1].whtName;
                                
                                
                            }else{
                                whtCertmapValue["date_"+category +"_"+cat_id] = "&nbsp;";
                                whtCertmapValue["pay_"+category +"_"+cat_id] = "&nbsp;";
                                whtCertmapValue["tax_"+category +"_"+cat_id] = "&nbsp;";
                                whtCertmapValue["content_"+category +"_"+cat_id] = "&nbsp;";
                            }
                        }
                        
                        
                    }else{
                        whtCertmapValue["date_"+category] = whtCertData[curwhtDocNo].CATEGORY[category][0].whtDate;
                        whtCertmapValue["pay_"+category] = addComma(Number(whtCertData[curwhtDocNo].CATEGORY[category][0].baseAmt).toFixed(2));
                        whtCertmapValue["tax_"+category] = addComma(Number(whtCertData[curwhtDocNo].CATEGORY[category][0].whtAmt).toFixed(2));
    
                    }
    
                }else{
                    whtCertmapValue["date_"+category] = '&nbsp;';
                    whtCertmapValue["pay_"+category] = '&nbsp;';
                    whtCertmapValue["tax_"+category] = '&nbsp;';
                    whtCertmapValue["content_"+category] = '&nbsp;';
    
                    if(category == 14 || category == 15){
                        for(var cat_id = 1; cat_id <= 3; cat_id++){
                            whtCertmapValue["date_"+category+"_"+cat_id] = '&nbsp;';
                            whtCertmapValue["pay_"+category+"_"+cat_id] = '&nbsp;';
                            whtCertmapValue["tax_"+category+"_"+cat_id] = '&nbsp;';
                            whtCertmapValue["content_"+category+"_"+cat_id] = '&nbsp;';
                        }
    
                    }
    
                }
            }
            
            whtCertmapValue["copies"] = 'ฉบับที่ 1 (สำหรับผู้ถูกหักภาษี ณ ที่จ่าย ใช้แนบพร้อมกับแบบแสดงรายการภาษี)';
            pdf_page.push(stringFormat(info_html, whtCertmapValue));
        
            whtCertmapValue["copies"] = 'ฉบับที่ 2 (สำหรับผู้ถูกหักภาษี ณ ที่จ่าย เก็บไว้เป็นหลักฐาน)';
            pdf_page.push(stringFormat(info_html, whtCertmapValue));
        
            whtCertmapValue["copies"] = 'ฉบับที่ 3 (สำหรับฝ่ายบัญชี)';
            pdf_page.push(stringFormat(info_html, whtCertmapValue));
        
            whtCertmapValue["copies"] = 'ฉบับที่ 4 (สำหรับผู้ออกหนังสือรับรองการหักภาษี ณ ที่จ่าย)';
            pdf_page.push(stringFormat(info_html, whtCertmapValue));
        // }
    
    
    } 


    // log.error({ title:'fileObj.getContents()', details: fileObj.getContents()} );

    
    pdf_page.push('</pdfset>');

    // log.debug({ title:'pdf_page', details: pdf_page.join('\n')} );


    if (params.text == 'T') {

        response.write(pdf_page.join('\n'));

    } else {

        // log.debug({ title:'fileObj.getContents()', details: pdf_page.join('\n')} );

        response.renderPdf({xmlString: pdf_page.join('\n')});
    }

}








// ################################################################################################
// ################################################################################################
// ========== Number Function
// ################################################################################################
// ################################################################################################

Number.prototype.noExponents = function() {
    var data = String(this).split(/[eE]/);
    if (data.length == 1) return data[0];

    var z = '', sign = this < 0 ? '-' : '', str = data[0].replace('.', ''), mag = Number(data[1]) + 1;

    if (mag < 0) {
        z = sign + '0.';
        while (mag++)
            z += '0';
        return z + str.replace(/^\-/, '');
    }
    mag -= str.length;
    while (mag--)
        z += '0';
    return str + z;
};

/**
 * If input data is NULL then return output data
 * 
 * @param {object} input Check null
 * @param {object} output Return output when input is null
 * @returns {object} object Return input when input is not null
 */
function nvl(input, output) {
    if (input != null) return input;
    if (output != null) return output;
    return '';
}

/**
 * @param {Number} num1
 * @param {Number} num2
 * @returns {Number} Return num1 + num2
 */
function addNumber(_num1, _num2) {
    var num1 = Number(nvl(_num1, 0));
    var num2 = Number(nvl(_num2, 0));
    var point1 = num1.noExponents().replace(/[-0-9]*./, '').length;
    var point2 = num2.noExponents().replace(/[-0-9]*./, '').length;
    var pointmax = (point1 > point2) ? point1 : point2;
    num1 = num1 + num2;
    num1 = num1.toFixed(pointmax);
    return Number(num1);
}

function addComma2Point(num) {
    if (num === undefined || num === null || num === '') return nvl(num);
    return addComma(Number(num).toFixed(2));
}

/**
 * @param {Number} num
 * @returns {string} Return number added comma
 */
function addComma(num) {
    if (!isNaN(num)) {
        // num = Number(num).toFixed(pointAmount);
        if (num.toString().indexOf('.') == -1) {
            num = num.toString() + '.0';
            num = num.toString().replace(/\B(?=(\d{3})+(?!\d).)/g, ",");
            num = num.slice(0, num.length - 2);
        } else {
            num = num.toString().replace(/\B(?=(\d{3})+(?!\d).)/g, ",");
        }
        return num;
        // return num.toString().replace(/\B(?=(\d{3})+(?!\d).)/g, ",");
    } else {
        return 0;
    }
}

function findDiscountAmount(recObj, i) {
    var discount_total = 0;
    var itemLen = recObj.getLineCount('item');

    for (var j = i + 1; j < itemLen; j++) {
        var itemType_j = recObj.getSublistValue('item', 'itemtype', j);
        var grossamt_j = recObj.getSublistValue('item', 'grossamt', j);
        if (itemType_j != 'Discount') break;

        discount_total = addNumber(discount_total, grossamt_j);
    }
    return discount_total;
}


function stringFormat(s, c) {
    return s.replace(/{([\w\s.-]+)}/g, function(m, p) {
        return c[p];
    });
};

