import { createContext, useContext, useEffect, useMemo, useState } from 'react';

// English and Hindi for the interface. Findings and fixes are translated from the reason code and its
// numbers. The AI wording and the policy excerpts come from the server in English and are labelled as such.
const en = {
  'skip': 'Skip to the main content',
  'nav.main': 'Main',
  'nav.check': 'Check an application',
  'nav.saved': 'Saved applications',
  'nav.review': 'Review queue',
  'brand.scope': 'Village help desk (demo)',
  'side.label': 'Product and navigation',
  'side.note': 'Synthetic schemes and people. Not official advice.',
  'role.applicant': 'Applicant desk',
  'role.reviewer': 'Reviewer (read-only)',
  'role.switch': 'Switch role',
  'lang.label': 'Language',
  'theme.label': 'Colour theme',
  'theme.light': 'Light', 'theme.dark': 'Dark', 'theme.auto': 'Auto', 'theme.autoTitle': 'Follow my device', 'theme.title': '{name} theme',
  'keys.open': 'Keyboard shortcuts',
  'hero.title': 'Check an application',
  'hero.lede': 'Find what would stop an application before it is submitted, so it is not rejected weeks later.',
  'hero.samples': 'Try a sample',
  'hero.samplesLabel': 'Start from a sample applicant',
  'sample.Ready to submit': 'Ready to submit',
  'sample.Certificate expired': 'Certificate expired',
  'sample.Income over the limit': 'Income over the limit',
  'sample.Missing documents': 'Missing documents',
  'tracker.label': 'How a check works',
  'tracker.fill': 'Fill in the details', 'tracker.rules': 'Rules decide', 'tracker.words': 'Plain words explain',
  'progress.group': 'Form progress', 'progress.name': 'Details filled in',
  'progress.text': '{done} of {total} details filled in', 'progress.ready': 'Ready to check',
  'form.label': 'Application details',
  'form.scheme': 'Scheme', 'form.which': 'Which scheme is this for?',
  'form.applicant': 'Applicant',
  'form.name': 'Full name', 'form.nameHint': 'Exactly as on the identity document',
  'form.id': 'ID number', 'form.idHint': '12 digits',
  'form.dob': 'Date of birth',
  'form.years': 'Years in the scheme area', 'form.yearsHint': '{min} or more needed',
  'form.income': 'Annual household income', 'form.incomeHint': 'Drag the bar or type the amount',
  'form.incomeOk': 'Within the income limit.', 'form.incomeOver': 'Above the limit of {limit}.',
  'form.incomeAdjust': 'Adjust annual household income', 'form.limit': 'Limit {limit}',
  'form.yearLess': 'One year less', 'form.yearMore': 'One year more',
  'form.docs': 'Documents in hand', 'form.docsLegend': 'Documents the applicant has',
  'form.certDate': 'Income certificate issue date', 'form.certHint': 'The date printed on the certificate',
  'btn.check': 'Check application', 'btn.checking': 'Checking', 'btn.clear': 'Clear', 'btn.saved': 'Saved applications',
  'hint.ok': '{found}. Meets the rule.', 'hint.fail': '{found}. Needs {need}.',
  'live.title': '{scheme}: rules at a glance', 'live.note': 'Quick hints as you type. The full check also looks the person up in the identity registry.',
  'live.age': 'Age', 'live.income': 'Income', 'live.residency': 'Residency', 'live.docs': 'Documents', 'live.cert': 'Income certificate',
  'need.ageMin': '{min} or over', 'need.ageRange': '{min} to {max}', 'need.income': 'Up to {max} a year',
  'need.residency': '{min} years or more', 'need.cert': 'Issued in the last {days} days',
  'found.age': 'Age {age}', 'found.years': '{n} years', 'found.year': '{n} year', 'found.docs': '{n} of {total} in hand', 'found.cert': '{n} days old',
  'result.label': 'Check result',
  'result.none': 'No result yet', 'result.noneBody': 'Fill in the form, or pick a sample, then check the application. The result and what to fix appear here.',
  'result.wait': 'Waiting for the plain-language wording. The result itself is already decided by the rules.', 'result.checking': 'Checking the application',
  'verdict.ready': 'Ready to submit', 'verdict.not_ready': 'Not ready yet', 'verdict.ineligible': 'Not eligible', 'verdict.submitted': 'Submitted',
  'summary.ready': 'Everything checks out. This application is ready to submit.',
  'summary.not_ready': 'This application is not ready yet. Fix the items below, then check it again.',
  'summary.ineligible': 'This applicant does not meet the scheme rules, so submitting would be rejected.',
  'summary.submitted': 'The application has been sent. It is saved with the status Submitted.',
  'result.fixOne': '{n} thing to fix', 'result.fixMany': '{n} things to fix', 'result.why': 'Why it does not qualify',
  'result.policy': 'Policy {id}', 'result.policyEn': '(policy text is in English)',
  'result.submit': 'Submit application', 'result.submitting': 'Submitting',
  'result.again': 'Check again', 'result.copy': 'Copy summary to share', 'result.copied': 'Copied to clipboard',
  'result.print': 'Print or save as PDF', 'result.listen': 'Read aloud', 'result.stop': 'Stop reading',
  'result.footAi': 'Wording by an AI model. The result comes from the rules, not the model.', 'result.footTemplate': 'Template wording. The result comes from the rules.',
  'result.footFallback': 'The AI wording was not used ({reason}).',
  'result.hiNote': 'Findings are shown in Hindi. The AI wording and policy text stay in English.',
  'result.stale': 'You changed the form after this check. Check again to get an up-to-date result.',
  'result.tools': 'Share this result',
  'fix.have': 'I have it', 'fix.edit': 'Edit this field',
  'saved.title': 'Saved applications', 'saved.lede': 'Every check is saved. Only applications that were ready could be submitted. Select a row to see what was found.',
  'review.title': 'Review queue', 'review.lede': 'Applications that applicants have submitted. This view is read-only. Select a row for the details.',
  'saved.refresh': 'Refresh', 'saved.filter': 'Filter by result',
  'filter.all': 'All', 'filter.ready': 'Ready', 'filter.not_ready': 'Not ready', 'filter.ineligible': 'Not eligible',
  'col.applicant': 'Applicant', 'col.scheme': 'Scheme', 'col.result': 'Result', 'col.status': 'Status', 'col.checked': 'Checked',
  'saved.idEnding': 'ID ending {n}', 'saved.submitted': 'Submitted', 'saved.notSubmitted': 'Not submitted',
  'saved.empty': 'No applications checked yet. Check one and it appears here.', 'saved.emptyReview': 'Nothing has been submitted yet.', 'saved.noMatch': 'Nothing matches this filter.',
  'saved.noProblems': 'No problems found. Every rule and document check passed.',
  'saved.findings': 'Findings for {name}',
  'saved.details': 'Income {income}, {years} years in the area, born {dob}',
  'saved.docsHeld': 'Documents ticked: {docs}',
  'history.title': 'Checks of this application',
  'history.item': 'Check {v}: {verdict}', 'history.open': '{n} to fix',
  'history.fixed': 'Fixed since check {v}: {items}', 'history.still': 'Still open: {items}', 'history.new': 'New in this check: {items}', 'history.none': 'Nothing was fixed or changed since check {v}.',
  'signin.title': 'Welcome to SchemeCheck', 'signin.lede': 'Check a welfare application before it is submitted.',
  'signin.applicant': 'Continue as an applicant', 'signin.applicantHint': 'No sign-in needed. You only see your own checks.',
  'signin.reviewer': 'Reviewer sign-in', 'signin.reviewerHint': 'Read-only view of submitted applications.',
  'signin.pin': 'Reviewer PIN', 'signin.go': 'Sign in as reviewer', 'signin.bad': 'That PIN is not right.',
  'signin.demo': 'Demo only: this simulates sign-in so the two roles can be shown. The demo PIN is review-demo.',
  'signin.back': 'Back',
  'toast.cleared': 'Form cleared.', 'toast.undo': 'Undo', 'toast.restored': 'Form restored.',
  'keys.title': 'Keyboard shortcuts', 'keys.close': 'Close',
  'keys.check': 'Check the application', 'keys.screen1': 'Go to Check an application', 'keys.screen2': 'Go to the saved list or review queue', 'keys.help': 'Show this list',
  'err.network': 'Cannot reach the server. Check that it is running and try again.',
  'reason.IDENTITY_NOT_FOUND.found': 'This ID number was not found in the identity registry.',
  'reason.IDENTITY_NOT_FOUND.fix': 'Re-check the 12-digit ID number against the identity document.'
};

const hi = {
  'skip': 'मुख्य सामग्री पर जाएँ',
  'nav.main': 'मुख्य', 'nav.check': 'आवेदन जाँचें', 'nav.saved': 'सहेजे गए आवेदन', 'nav.review': 'समीक्षा सूची',
  'brand.scope': 'ग्राम सहायता केंद्र (डेमो)', 'side.label': 'उत्पाद और नेविगेशन',
  'side.note': 'काल्पनिक योजनाएँ और लोग। यह सरकारी सलाह नहीं है।',
  'role.applicant': 'आवेदक', 'role.reviewer': 'समीक्षक (केवल देखने के लिए)', 'role.switch': 'भूमिका बदलें',
  'lang.label': 'भाषा', 'theme.label': 'रंग थीम', 'theme.light': 'हल्का', 'theme.dark': 'गहरा', 'theme.auto': 'स्वतः', 'theme.autoTitle': 'मेरे डिवाइस के अनुसार', 'theme.title': '{name} थीम',
  'keys.open': 'कीबोर्ड शॉर्टकट',
  'hero.title': 'आवेदन जाँचें',
  'hero.lede': 'जमा करने से पहले पता करें कि आवेदन में क्या रुकावट है, ताकि हफ्तों बाद उसे अस्वीकार न किया जाए।',
  'hero.samples': 'नमूना आज़माएँ', 'hero.samplesLabel': 'नमूना आवेदक से शुरू करें',
  'sample.Ready to submit': 'जमा करने के लिए तैयार', 'sample.Certificate expired': 'प्रमाणपत्र की अवधि समाप्त',
  'sample.Income over the limit': 'आय सीमा से अधिक', 'sample.Missing documents': 'दस्तावेज़ अधूरे',
  'tracker.label': 'जाँच कैसे काम करती है', 'tracker.fill': 'विवरण भरें', 'tracker.rules': 'नियम निर्णय करते हैं', 'tracker.words': 'सरल शब्दों में समझाया जाता है',
  'progress.group': 'फ़ॉर्म की प्रगति', 'progress.name': 'भरे गए विवरण',
  'progress.text': '{total} में से {done} विवरण भरे गए', 'progress.ready': 'जाँचने के लिए तैयार',
  'form.label': 'आवेदन का विवरण',
  'form.scheme': 'योजना', 'form.which': 'यह किस योजना के लिए है?',
  'form.applicant': 'आवेदक',
  'form.name': 'पूरा नाम', 'form.nameHint': 'ठीक वैसे जैसे पहचान पत्र पर है',
  'form.id': 'पहचान संख्या', 'form.idHint': '12 अंक',
  'form.dob': 'जन्म तिथि',
  'form.years': 'योजना क्षेत्र में वर्ष', 'form.yearsHint': 'कम से कम {min} चाहिए',
  'form.income': 'परिवार की वार्षिक आय', 'form.incomeHint': 'पट्टी खींचें या राशि लिखें',
  'form.incomeOk': 'आय सीमा के भीतर है।', 'form.incomeOver': '{limit} की सीमा से अधिक।',
  'form.incomeAdjust': 'वार्षिक आय समायोजित करें', 'form.limit': 'सीमा {limit}',
  'form.yearLess': 'एक वर्ष कम', 'form.yearMore': 'एक वर्ष अधिक',
  'form.docs': 'उपलब्ध दस्तावेज़', 'form.docsLegend': 'आवेदक के पास मौजूद दस्तावेज़',
  'form.certDate': 'आय प्रमाणपत्र जारी होने की तिथि', 'form.certHint': 'प्रमाणपत्र पर छपी तिथि',
  'btn.check': 'आवेदन जाँचें', 'btn.checking': 'जाँच हो रही है', 'btn.clear': 'साफ़ करें', 'btn.saved': 'सहेजे गए आवेदन',
  'hint.ok': '{found}। नियम पूरा होता है।', 'hint.fail': '{found}। चाहिए: {need}।',
  'live.title': '{scheme}: नियम एक नज़र में', 'live.note': 'लिखते समय त्वरित संकेत। पूरी जाँच में पहचान रजिस्टर में भी व्यक्ति को खोजा जाता है।',
  'live.age': 'आयु', 'live.income': 'आय', 'live.residency': 'निवास अवधि', 'live.docs': 'दस्तावेज़', 'live.cert': 'आय प्रमाणपत्र',
  'need.ageMin': '{min} या अधिक', 'need.ageRange': '{min} से {max}', 'need.income': 'प्रति वर्ष {max} तक',
  'need.residency': '{min} वर्ष या अधिक', 'need.cert': 'पिछले {days} दिनों में जारी',
  'found.age': 'आयु {age}', 'found.years': '{n} वर्ष', 'found.year': '{n} वर्ष', 'found.docs': '{total} में से {n} उपलब्ध', 'found.cert': '{n} दिन पुराना',
  'result.label': 'जाँच का परिणाम',
  'result.none': 'अभी कोई परिणाम नहीं', 'result.noneBody': 'फ़ॉर्म भरें या कोई नमूना चुनें, फिर आवेदन जाँचें। परिणाम और क्या सुधारना है, यहाँ दिखेगा।',
  'result.wait': 'सरल भाषा के शब्दों की प्रतीक्षा है। परिणाम नियमों द्वारा पहले ही तय हो चुका है।', 'result.checking': 'आवेदन की जाँच हो रही है',
  'verdict.ready': 'जमा करने के लिए तैयार', 'verdict.not_ready': 'अभी तैयार नहीं', 'verdict.ineligible': 'पात्र नहीं', 'verdict.submitted': 'जमा हो गया',
  'summary.ready': 'सब कुछ ठीक है। यह आवेदन जमा करने के लिए तैयार है।',
  'summary.not_ready': 'यह आवेदन अभी तैयार नहीं है। नीचे दी गई बातें सुधारें, फिर दोबारा जाँचें।',
  'summary.ineligible': 'यह आवेदक योजना के नियम पूरे नहीं करता, इसलिए जमा करने पर आवेदन अस्वीकार हो जाएगा।',
  'summary.submitted': 'आवेदन भेज दिया गया है। इसे "जमा हो गया" स्थिति के साथ सहेजा गया है।',
  'result.fixOne': 'सुधारने के लिए {n} बात', 'result.fixMany': 'सुधारने के लिए {n} बातें', 'result.why': 'यह योग्य क्यों नहीं है',
  'result.policy': 'नीति {id}', 'result.policyEn': '(नीति का पाठ अंग्रेज़ी में है)',
  'result.submit': 'आवेदन जमा करें', 'result.submitting': 'जमा हो रहा है',
  'result.again': 'फिर से जाँचें', 'result.copy': 'साझा करने के लिए सारांश कॉपी करें', 'result.copied': 'क्लिपबोर्ड पर कॉपी हो गया',
  'result.print': 'प्रिंट करें या PDF सहेजें', 'result.listen': 'पढ़कर सुनाएँ', 'result.stop': 'पढ़ना रोकें',
  'result.footAi': 'शब्द AI मॉडल के हैं। परिणाम नियमों से आता है, मॉडल से नहीं।', 'result.footTemplate': 'टेम्पलेट के शब्द। परिणाम नियमों से आता है।',
  'result.footFallback': 'AI के शब्द इस्तेमाल नहीं हुए ({reason})।',
  'result.hiNote': 'निष्कर्ष हिंदी में हैं। AI के शब्द और नीति का पाठ अंग्रेज़ी में ही रहते हैं।',
  'result.stale': 'इस जाँच के बाद आपने फ़ॉर्म बदला है। ताज़ा परिणाम के लिए फिर से जाँचें।',
  'result.tools': 'इस परिणाम को साझा करें',
  'fix.have': 'मेरे पास है', 'fix.edit': 'यह फ़ील्ड बदलें',
  'saved.title': 'सहेजे गए आवेदन', 'saved.lede': 'हर जाँच सहेजी जाती है। केवल तैयार आवेदन ही जमा हो सकते थे। क्या मिला, यह देखने के लिए पंक्ति चुनें।',
  'review.title': 'समीक्षा सूची', 'review.lede': 'आवेदकों द्वारा जमा किए गए आवेदन। यह दृश्य केवल देखने के लिए है। विवरण के लिए पंक्ति चुनें।',
  'saved.refresh': 'ताज़ा करें', 'saved.filter': 'परिणाम के अनुसार छाँटें',
  'filter.all': 'सभी', 'filter.ready': 'तैयार', 'filter.not_ready': 'तैयार नहीं', 'filter.ineligible': 'पात्र नहीं',
  'col.applicant': 'आवेदक', 'col.scheme': 'योजना', 'col.result': 'परिणाम', 'col.status': 'स्थिति', 'col.checked': 'जाँच की तिथि',
  'saved.idEnding': 'पहचान संख्या का अंत {n}', 'saved.submitted': 'जमा हो गया', 'saved.notSubmitted': 'जमा नहीं हुआ',
  'saved.empty': 'अभी कोई आवेदन नहीं जाँचा गया। एक जाँचें तो वह यहाँ दिखेगा।', 'saved.emptyReview': 'अभी तक कोई आवेदन जमा नहीं हुआ।', 'saved.noMatch': 'इस फ़िल्टर से कुछ मेल नहीं खाता।',
  'saved.noProblems': 'कोई समस्या नहीं मिली। सभी नियम और दस्तावेज़ जाँच पास हुईं।',
  'saved.findings': '{name} के निष्कर्ष',
  'saved.details': 'आय {income}, क्षेत्र में {years} वर्ष, जन्म {dob}',
  'saved.docsHeld': 'चिह्नित दस्तावेज़: {docs}',
  'history.title': 'इस आवेदन की जाँचें',
  'history.item': 'जाँच {v}: {verdict}', 'history.open': 'सुधारने के लिए {n}',
  'history.fixed': 'जाँच {v} के बाद सुधारा गया: {items}', 'history.still': 'अब भी खुला: {items}', 'history.new': 'इस जाँच में नया: {items}', 'history.none': 'जाँच {v} के बाद कुछ नहीं बदला।',
  'signin.title': 'SchemeCheck में आपका स्वागत है', 'signin.lede': 'कल्याण योजना का आवेदन जमा करने से पहले जाँचें।',
  'signin.applicant': 'आवेदक के रूप में जारी रखें', 'signin.applicantHint': 'साइन-इन की ज़रूरत नहीं। आप केवल अपनी जाँचें देखते हैं।',
  'signin.reviewer': 'समीक्षक साइन-इन', 'signin.reviewerHint': 'जमा किए गए आवेदनों का केवल-देखने वाला दृश्य।',
  'signin.pin': 'समीक्षक पिन', 'signin.go': 'समीक्षक के रूप में साइन इन करें', 'signin.bad': 'यह पिन सही नहीं है।',
  'signin.demo': 'केवल डेमो: यह साइन-इन का अनुकरण है ताकि दोनों भूमिकाएँ दिखाई जा सकें। डेमो पिन review-demo है।',
  'signin.back': 'वापस',
  'toast.cleared': 'फ़ॉर्म साफ़ हो गया।', 'toast.undo': 'पूर्ववत करें', 'toast.restored': 'फ़ॉर्म वापस आ गया।',
  'keys.title': 'कीबोर्ड शॉर्टकट', 'keys.close': 'बंद करें',
  'keys.check': 'आवेदन जाँचें', 'keys.screen1': 'आवेदन जाँचें स्क्रीन पर जाएँ', 'keys.screen2': 'सहेजी सूची या समीक्षा सूची पर जाएँ', 'keys.help': 'यह सूची दिखाएँ',
  'err.network': 'सर्वर से संपर्क नहीं हो सका। जाँचें कि वह चालू है, फिर दोबारा कोशिश करें।',
  'reason.IDENTITY_NOT_FOUND.found': 'यह पहचान संख्या पहचान रजिस्टर में नहीं मिली।',
  'reason.IDENTITY_NOT_FOUND.fix': 'पहचान पत्र से 12 अंकों की संख्या दोबारा मिलाएँ।',
  'reason.NAME_MISMATCH.found': 'नाम "{name}" पहचान रिकॉर्ड से मेल नहीं खाता।',
  'reason.NAME_MISMATCH.fix': 'नाम ठीक वैसे लिखें जैसे पहचान पत्र पर है।',
  'reason.DOB_MISMATCH.found': 'जन्म तिथि पहचान रिकॉर्ड से मेल नहीं खाती।',
  'reason.DOB_MISMATCH.fix': 'जन्म तिथि को पहचान पत्र के अनुसार सुधारें।',
  'reason.AGE_BELOW_MIN.found': 'आयु {age} न्यूनतम {min} से कम है।',
  'reason.AGE_BELOW_MIN.fix': 'न्यूनतम आयु पूरी होने तक इस योजना के लिए आवेदन नहीं किया जा सकता।',
  'reason.AGE_ABOVE_MAX.found': 'आयु {age} अधिकतम {max} से अधिक है।',
  'reason.AGE_ABOVE_MAX.fix': 'अधिकतम आयु से ऊपर के आवेदकों के लिए यह योजना बंद है।',
  'reason.INCOME_ABOVE_LIMIT.found': 'वार्षिक आय {income} सीमा {limit} से अधिक है।',
  'reason.INCOME_ABOVE_LIMIT.fix': 'आँकड़ा गलत लिखा गया हो तभी सुधारें; अन्यथा यह योजना लागू नहीं होती।',
  'reason.RESIDENCY_TOO_SHORT.found': '{years} वर्ष की निवास अवधि न्यूनतम {min} वर्ष से कम है।',
  'reason.RESIDENCY_TOO_SHORT.fix': 'निवास अवधि पूरी होने पर फिर आवेदन करें।',
  'reason.MISSING_DOC.found': '{doc} नहीं है।',
  'reason.MISSING_DOC.fix': 'जमा करने से पहले {doc} जोड़ें।',
  'reason.INCOME_CERT_DATE_MISSING.found': 'आय प्रमाणपत्र पर जारी होने की तिथि नहीं है।',
  'reason.INCOME_CERT_DATE_MISSING.fix': 'आय प्रमाणपत्र पर छपी तिथि दर्ज करें।',
  'reason.INCOME_CERT_EXPIRED.found': 'आय प्रमाणपत्र {days} दिन पुराना है; सीमा {limit} दिन है।',
  'reason.INCOME_CERT_EXPIRED.fix': 'नया आय प्रमाणपत्र बनवाएँ और उसकी जारी तिथि दर्ज करें।',
  'doc.identity_proof': 'पहचान प्रमाण', 'doc.age_proof': 'आयु प्रमाण', 'doc.income_certificate': 'आय प्रमाणपत्र', 'doc.bank_passbook': 'बैंक पासबुक',
  'doc.marksheet': 'अंक पत्र', 'doc.enrolment_letter': 'नामांकन पत्र', 'doc.land_record': 'भूमि रिकॉर्ड',
  'scheme.elder-care-pension': 'वृद्धजन देखभाल पेंशन', 'scheme.merit-scholarship': 'मेधावी छात्रवृत्ति', 'scheme.farm-input-subsidy': 'कृषि सामग्री सब्सिडी',
  'scheme.elder-care-pension.summary': '60 वर्ष और उससे अधिक आयु के कम आय वाले निवासियों के लिए मासिक भुगतान।',
  'scheme.merit-scholarship.summary': '17 से 25 वर्ष के कम आय वाले परिवारों के छात्रों के लिए वार्षिक ट्यूशन अनुदान।',
  'scheme.farm-input-subsidy.summary': 'छोटे किसान परिवारों के लिए सस्ते बीज और उर्वरक।'
};

const DICTS = { en, hi };
const LANG_KEY = 'schemecheck-lang';
const fill = (s, params = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? `{${k}}`));

function readLang() {
  try { return localStorage.getItem(LANG_KEY) === 'hi' ? 'hi' : 'en'; } catch { return 'en'; }
}

const LangContext = createContext({ lang: 'en', setLang() {}, t: (k, p) => fill(en[k] ?? k, p) });

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(readLang);
  const setLang = (l) => {
    setLangState(l);
    try { l === 'hi' ? localStorage.setItem(LANG_KEY, 'hi') : localStorage.removeItem(LANG_KEY); } catch { /* storage blocked */ }
  };
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const value = useMemo(() => ({
    lang, setLang,
    t: (key, params) => fill(DICTS[lang][key] ?? en[key] ?? key, params)
  }), [lang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** Names that come from the API are translated by id when Hindi is on, and left alone otherwise. */
export const useNames = () => {
  const { lang, t } = useLang();
  const has = (k) => lang === 'hi' && hi[k];
  return {
    scheme: (s) => (has(`scheme.${s.id}`) ? t(`scheme.${s.id}`) : s.name),
    summary: (s) => (has(`scheme.${s.id}.summary`) ? t(`scheme.${s.id}.summary`) : s.summary),
    doc: (id, labels) => (has(`doc.${id}`) ? t(`doc.${id}`) : labels?.[id] ?? id)
  };
};

/**
 * The finding and the fix for one reason. English uses the server's own sentences; Hindi builds them
 * from the code and its numbers, so nothing needs a second round trip.
 */
export function reasonText(reason, { lang, t }, docLabels) {
  if (lang !== 'hi' || !hi[`reason.${reason.code}.found`]) return { found: reason.message, fix: reason.fix };
  const p = { ...(reason.params ?? {}) };
  if (p.docId) p.doc = t(`doc.${p.docId}`);
  const fmt = new Intl.NumberFormat('en-IN');
  for (const k of ['income', 'limit']) if (typeof p[k] === 'number' && reason.code === 'INCOME_ABOVE_LIMIT') p[k] = fmt.format(p[k]);
  return { found: t(`reason.${reason.code}.found`, p), fix: t(`reason.${reason.code}.fix`, p) };
}
