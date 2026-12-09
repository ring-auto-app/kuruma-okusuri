const CACHE_NAME = "car-nappy-v68r9-preview-fix4";
const OFFLINE_URL = "./offline.html";

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./splash.html",
  "./offline.html",
  "./login.html",
  "./factory_home.html",
  "./dealer_home.html",
  "./user_home.html",
  "./maintenance_input.html",
  "./factory_input.html",
  "./dealer_input.html",
  "./car_add.html",
  "./vehicle_info.html",
  "./history.html",
  "./daily_history.html",
  "./inspection_biz.html",
  "./inspection_user.html",
  "./user_inspection_history.html",
  "./vehicles.html",
  "./factory_edit_list.html",
  "./factory_history.html",
  "./user_history.html",
  "./rental_fleet.html",
  "./rental-fleet.v61.js",
  "./rental-fleet.css",
  "./fleet_check_sheet.html",
  "./fleet-check-sheet.js",
  "./fleet-check-sheet.css",
  "./fleet-check-sheet-pdf.js",
  "./vendor/pdf-lib.min.js",
  "./car-add-date.js",
  "./common.css",
  "./app.js",
  "./theme.js",
  "./ring-media-import.js",
  "./gemini-ocr.js",
  "./gemini-invoice-ocr.js",
  "./ring-media-import.js?v=20261114-v39",
  "./gemini-invoice-ocr.js?v=20261114-v39",
  "./vendor/pdfjs/pdf.min.mjs",
  "./vendor/pdfjs/pdf.worker.min.mjs",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./owner-platform.js",
  "./owner-platform-ui.js",
  "./vendor/qr/qrcode.js",
  "./admin_dashboard.html",
  "./biz_register.html",
  "./change_password.html",
  "./contact.html",
  "./daily_history_detail.html",
  "./dealer_admin.html",
  "./dealer_info.html",
  "./demo_preview.html",
  "./detail.html",
  "./factory_admin.html",
  "./factory_detail.html",
  "./factory_edit_detail.html",
  "./factory_info.html",
  "./factory_inspection.html",
  "./factory_search.html",
  "./faq.html",
  "./forgot_password.html",
  "./history_visibility_settings.html",
  "./history_detail.html",
  "./manual.html",
  "./privacy.html",
  "./qr_scan.html",
  "./register.html",
  "./reset_password.html",
  "./terms.html",
  "./tokushoho.html",
  "./user_detail.html",
  "./user_fav_shops.html",
  "./user_fav_shop_edit.html",
  "./user_inspection.html",
  "./user_line_callback.html",
  "./user_login.html",
  "./user_mypage.html",
  "./user_past_vehicles.html",
  "./user_sub_invite_accept.html",
  "./vehicle_detail.html",
  "./staff_admin.js",
  "./vin-search.js",
  "./account_withdraw.html",
  "./user_detail.htm",
  "./common.css?v=20261209-v68r9-preview-fix4",
  "./app.js?v=20261209-v68r9-preview-fix4",
  "./owner-platform.js?v=20261209-v68r9-preview-fix4",
  "./vendor/qr/qrcode.js?v=20261209-v68r9-preview-fix4",
  "./owner-platform-ui.js?v=20261209-v68r9-preview-fix4",
  "./gemini-ocr.js?v=20261209-v68r9-preview-fix4",
  "./staff_admin.js?v=20261209-v68r9-preview-fix4",
  "./vin-search.js?v=20261209-v68r9-preview-fix4",
  "./fleet-check-sheet.css?v=20261209-v68r9-preview-fix4",
  "./fleet-check-sheet.js?v=20261209-v68r9-preview-fix4",
  "./fleet-check-sheet-pdf.js?v=20261209-v68r9-preview-fix4",
  "./rental-fleet.css?v=20261209-v68r9-preview-fix4",
  "./rental-fleet.v61.js?v=20261209-v68r9-preview-fix4",
  "./theme.js?v=20261209-v68r9-preview-fix4",
  "./ring-vehicle-sync.js?v=20261209-v68r9-preview-fix4"
];

// Hash the exact response bytes. The release manifest admits only the approved LF/CRLF byte sequences.
// Changing these files requires new hashes AND a new CACHE_NAME.
// Both bare URLs (already-open pages) and versioned URLs must contain the same release bytes.
const RELEASE_SHA256 = {
  "./admin_dashboard.html": [
    "8bf7f38fdc2626d97c07bc3e4b594a4a6581100c6cab538d0609cf9cb5cbfc2b",
    "1a359ec1e2930421e8baef7779aaf656361bdf93c045609257c99f07357cafc9"
  ],
  "./app.js": [
    "418e0c52e851cfbcfcb840b0cbb0ed36da0b5ce361864bbafe167930d6ad080d",
    "770b7e5e7fd2eee3dd7c269d0cc449397a6a9c6b017540c149c1d2ad89734ad9"
  ],
  "./biz_register.html": [
    "3afa846024671e80380da86d0d2b9904cb696f1a6a55152f41519800deaf3cf8",
    "45ad76d92287ce09e053067231c7bd8b88f3fcf28d1d2a635848fde4bb1937f1"
  ],
  "./car_add.html": [
    "a79bbfbb63d6e31b3b03978efa9671b29b95413fdf1ac876af47d13dec6e5ec9",
    "538204476cd543b8032a66530025141374355c00fe8786b88c9ae9ebe250d05a"
  ],
  "./car-add-date.js": [
    "4458b2a5c43b9e5738b06441e53bdc187ad1cc4a666709fc98e980193dac8257",
    "75a157f6b047cdcf356d5381aa9eb56a64b7cae63d095b37f4c4a061e19db1af"
  ],
  "./change_password.html": [
    "e379510dc71fd4baf807d5f324b487c0635a4669fcd1a04bc96230139a014b8d",
    "4a93d5e130fa106dcd05b1a2200b647717b0fa55069b4a20bf2cdab0d819b70e"
  ],
  "./common.css": [
    "5e69cb40f769b5304ca740f17297eec2f1a411728201f772ebde1cfb19a77cfa",
    "999a85b571f8d2231945f91f695d2ad7a650ce22760d4a20eeb532fd707fa01b"
  ],
  "./contact.html": [
    "88a3cff85991657815a5dbd7fa2a94b44f09d3ad6eb1b99b006c3067666c3565",
    "cd7d64758d9eae09a30c27f05604d9163ee02745e82e420fd5c0cb1263cc59e0"
  ],
  "./daily_history.html": [
    "9e9acdc95128cacb1e9c590c94e4634a7084880cc673d8dd1b50b49844a713e5",
    "baa677ea726fc538f58831f745995f897de348c54e9c9eaf0887d444dac54b80"
  ],
  "./daily_history_detail.html": [
    "83403bfbe1e526705603c6f462c1778d67cec155f26ec35ec4a01638f960dffd",
    "222d1f8c15a32bd04282cb5a19e0d41561fd362fa6f14b319e971533bcc02ef5"
  ],
  "./dealer_admin.html": [
    "afdec9e6b64240fdbe43d5f65664d8083307d203567857364e23447ce98c3817",
    "f18f2aff8be61cd569dce1ddf4d41901379b5fb2a9f7ff63c8f5d4d53b9e96c0"
  ],
  "./dealer_home.html": [
    "de8eea71a5277706968de7da3fa24fcf4b90a8810db64ca4897840d0c8955042",
    "74404a2ff05ed064c9fc7c57b7456bb3fa5970e98ca62da4b06a760038411ccc"
  ],
  "./dealer_info.html": [
    "c1aea158536f2d06d06e71047d6e0b12656fa5c6fbddbcba3aa84f9e44a67cfa",
    "8f73ad0a61afa42aa4b0c62953ca5ce88dd4f208c3f40c305cdbbf5af2227036"
  ],
  "./dealer_input.html": [
    "398f67ff05242d285f519fcdcfa9419344d2f1336cede607aaff18493ff659e8",
    "b640758cf384b893d8e1c3143dbccbbfcb3bedf8d424c8d936169f55d6e78c05"
  ],
  "./demo_preview.html": [
    "d8e635e5f913a09ab7eede5604508a8084f38ecf82a37e5bb277128f7c8ca16a",
    "ff96458aef340c809aeed9770ea70242d31dc154b8f6ca1e320283eb9ef0fe89"
  ],
  "./detail.html": [
    "abcec4ae8cc6dd1bceae5a14b131b09abe4a49bd43b8704a56cd4529ddbbd6e9",
    "6a5b5e5c761ff507b2a23244b28b9ea5af3f2c926c1b2640370f0ae4ea288e04"
  ],
  "./factory_admin.html": [
    "263827102d3ac5352552cae673b287ab8be8accfb77411f9763ac76b47083d0b",
    "3e7dd962e1d527eb05c12ba94d7e07b6454d7f98c37bb57f7e500cbe7ff48baa"
  ],
  "./factory_detail.html": [
    "ef41c4cc7b0193f98147aa4e89c0c7adb110cf2a3bb37543980657bc8e26dae6",
    "132a3dde50cfeb0c1101c862ffbceb60975762a0a029b08b7ba064ae4ae8b66f"
  ],
  "./factory_edit_detail.html": [
    "909f4f71f8e7ffc68f1aede3ff029de998ec4c1e355f6254cc5de7b50836ae79",
    "72258413bbbc26c116235ac0cdb445cdd91c063a7b9456e03442a006c1d90eeb"
  ],
  "./factory_edit_list.html": [
    "5b216fdeaf1ea4ab5e1d79ef82924f21365a3a30e645be18ab2114654ae81813",
    "b761fb6af2ece18d4a5734292493312059fb5984d74515fa3e30ca9767993366"
  ],
  "./factory_history.html": [
    "8c85ede45cd27048190e3c662d8799b2a164acadd580705198084630eb4c5007",
    "f63757f0b3fe9b9d6d42eb41b9de7ffe8ab429f09b756b4e2bc6b534482067dc"
  ],
  "./factory_home.html": [
    "9b81ae211207b15c4003709efdc409413920990f42163d396ab908b1e5b4bce4",
    "32f80cb30e38e092f83949037228d65c3b7c7dc6574a2b2db4496cedbf7888c7"
  ],
  "./factory_info.html": [
    "e9795d476faf86898e604081401bf5991b5d2edb04bbd05e892ebfab9e59db31",
    "9a7871d1cb096de9e35f50099c26c782db32a73ab71ace8cb9e8470ff892d455"
  ],
  "./factory_input.html": [
    "309536020987002188d7ca52331da7e31a6bbc4934eca327f3ffb4efc38197ab",
    "a9e6a084d8777b4d06ab1b8afa495799021d2a7aebf1c049fe95b1f06cb91654"
  ],
  "./factory_inspection.html": [
    "22a077925906d3f189702689063ab262db6c6acc88f5f856ab7a2d938df6ffd0",
    "1a57266ceed3af97ed1ac3e6862e2b11cc34d4dc4ba1edba1a768caee9bb4ff9"
  ],
  "./factory_search.html": [
    "ee2fb8bde55a9ab2a1445ba0aabd302230bfac67e01a1fd77d5dfd697a206f0e",
    "c78a13bb853be1d02a944d26de1c6ab93cad531799748a469ac8267aecdceb62"
  ],
  "./faq.html": [
    "3a5e1f1ac16ad6b524cdb49e3759e5746164fbb9f7d8e7ea1b2b667ba694ab27",
    "560403fc1455cd5a4261f6e794f00f726eb8e554d6194cf38b94d7bbd98cd0ca"
  ],
  "./fleet_check_sheet.html": [
    "422badc628194fa32f178ce563d61cbdfee463c4874307def4d7e4b1fcc15f6a",
    "f93f87b92205500945d85dd22947c4ac2f8fd627a748362c4019010843a02ca3"
  ],
  "./fleet-check-sheet.css": [
    "2949529d5139af1eaf96e233b6b37aca030134b48598045ec54f078fb0a03f5c",
    "bb78956fa062dd763693534c4bece1c4625cd5cd4a4596366632bfcb8f216cc0"
  ],
  "./fleet-check-sheet.js": [
    "c56233eb0643972da7fce628a6661d0d25d8e37889206e4ae249400eb89da14e",
    "8065ae330fbefbb4060175650fa6945ead0597c3c8d8d5f928c04de5fa173493"
  ],
  "./fleet-check-sheet-pdf.js": [
    "e69861c25682712c47fdf743d027fa1a8ee98f9fddbf5b86bd5e087c4dffa88e",
    "3a14b1a58ecec3d0cd78bf27d5f4dce76c45b2716e4cc4595090e23c46edc236"
  ],
  "./forgot_password.html": [
    "d84d468d8dbff302c56d78692d3185753a1e3506b5984a2d326f85e0a07b988d",
    "5ed87a0d8cccc10d9d9d17a734a886ced86405d40593b9f32e4c695cfdefd2fd"
  ],
  "./gemini-invoice-ocr.js": [
    "96b4d24691a84ffd58046fbf7270e0107cfd4eb27debb9a0f33c9f98f32b03d7",
    "6cc98c30bea1ee53e9d437de91aa8688e841fa124aff999d8b390425759b58e5"
  ],
  "./gemini-ocr.js": [
    "bdf43f4fd276473dc69b106a7da67103167b4c315ff21317e906574a109cb113",
    "9ffd58d7d2dc31140cf93f26285c1af64f6f3ddc9f7c4b4bd9b07217f765e776"
  ],
  "./history.html": [
    "b4aa3927431f7db68326dc63c7c024c1854f6cd68f74abe31196440f6bc73a5f",
    "8ab74feca879f2f7ced0eba7b1bc53b42290ac862023aa2266a5a46d0f16ab8f"
  ],
  "./history_detail.html": [
    "4586185fa760d722c071bc27412f9bc63bf612770cb2c99641f2fd2e32543e22",
    "c41b68d5bdeb8a43e24fe1498b5614e4647f7f8450baec725048a56bb3568485"
  ],
  "./history_visibility_settings.html": [
    "dd5400497621dce3d52031940737bb47baf6a192129c443e3e83e727dba423a2",
    "1b772172d21c3c00d9e4233d2405a50895f1de6a0f1567e333ecdfc99aa92c6e"
  ],
  "./index.html": [
    "a90b541c9ff9683351f25be7f9b51a0bb32c36b11341f22434dd1bd7d4ad547a",
    "14ba39cf665310c98fac88dbf4c52718845b3b070e4e26f5521b994b784813ba"
  ],
  "./inspection_biz.html": [
    "2fdefdba39170b65ff179bc3af31457235590f59e916f9efd68d8b746106982d",
    "359feaea3501627a262fa20c2b0083a1512cd9b1a026fcb1a9ebd2f578b216e9"
  ],
  "./inspection_user.html": [
    "7fa3994f0eaceb1d80abb22631b3a659f3c55943567eadfd7d3011c1fb40cca6",
    "14e1fa3cc010ac257b9407619a29c922e16b05e0b1a3778113893fbc9df2c97d"
  ],
  "./login.html": [
    "0fb305d35dee37c549cc6f347329f2886dc8ed74d9a2eaaa91c0b0e9b9aac9d0",
    "5e110c8c1e9875b280ddbdad72c7a60fe64117d40f3e2b36ad2e00ef0703eb1c"
  ],
  "./maintenance_input.html": [
    "61627b06a163553d08bbb88f64155088fe4f05b624c1f3e51304efc85d5fa4d6",
    "ba194a488b898db9630cc00573d6a42ca30303a442df83bed0ecaa56da1b2f74"
  ],
  "./manual.html": [
    "917626f62676516c929b3ec6acc3367d74f919d2df352a08854dba7424bcb296",
    "5d036e248ffafa6dd16b7b18c8f776f0bdc3473ac8a3723e763666538a716eb1"
  ],
  "./offline.html": [
    "4c56118c85ce1c30e9858ccf51752a1d811ff33e43526ef238c8ecfca7b9f4ea",
    "6cd6297c30cf1405df7c04b88a8ade985babf7f64f004d9516300da5efb2e518"
  ],
  "./owner-platform.js": [
    "a550e285e9fab90f1409125cd689d938ddbae659444956701c16caf304e43de3",
    "4d3d35c29c5d2f223257581df0e1890ebb230d9ba60ca19efec9172b9f47fbae"
  ],
  "./owner-platform-ui.js": [
    "11c22159d8a79a34d1fc16a32c2ecb17eeb19a2546d715c4f75841e2cde678b0",
    "69a90f8ae41ce2234888dea1b5e9a3f68df7cffc13f499f83a0d55fe3e8ce669"
  ],
  "./privacy.html": [
    "f16711985c5a8397f4d38761a243967a96c14d51d81fec48d1654ea3eed723ca",
    "96bdb17856669a9da859ffe71ecf582df2f49eb03aea5b9ad4ba15b4aef56765"
  ],
  "./qr_scan.html": [
    "e3ea14bcb5f4b825b255600d32631e64004153fb92d120e38f286d2cbbb4476d",
    "b692dde9a018898431a5edf4081c91a1cc95418197ecac14017276bad1939623"
  ],
  "./register.html": [
    "e18553c8cba3badc903643541e37d64b3281e58ee89347d570522426dc06fab0",
    "864293f1bcbf49ea6af8434c0cd9e6205fd86788ba83996df0c55fa08f8cf5b1"
  ],
  "./rental_fleet.html": [
    "6118f9931de6939914d49e72b842ab12c4c0368111c25156669c2765a132cc20",
    "188feb18e8d9f7489fe13e545f3a784f3f86c336f2aa1c580f8a216b3ca760b5"
  ],
  "./rental-fleet.css": [
    "ccf0e020e20fb8be802aa56a136cfbcb62a44d607431dd635de2ea1f890e963f",
    "2f12fc5116567d9f308dfb7a7b9a820ea660f4b88670c2fff15e70945f2c23cc"
  ],
  "./rental-fleet.js": [
    "228ed6b594838daf829a7025b28b08d6b838af5c6dc7391d77616323e95c06fc",
    "e72b7a92a4f0e901408e2c8cc61aa539f4eaa4dd75b4dafbacd0dedd04488885"
  ],
  "./rental-fleet.v61.js": [
    "f9a2e4e05146a73c92664a72ccabe5a40ca3b3c541e5f5d9e8161e19f3a8c736",
    "f9de37bcc70d9f94883f686a3fc03a59436f1362b392572b9746c8dce8507fd1"
  ],
  "./reset_password.html": [
    "879b626d6b752ee1daf9c570198b1c1e5ae0be0d5374fa0ee524c18a98db7add",
    "ffd66acadbf5548a19c2cce5aca851e45fbfcf5e01d2e538e6abc3b229a21ac0"
  ],
  "./ring-media-import.js": [
    "640d189cd264ac5b9060719f6eda573680b8c65cd6344e44c158e1aec89dbbea",
    "7d6821ff2bb52c70e2ca52ef2254e297300e3418f1aec160e98cc708d39308a8"
  ],
  "./splash.html": [
    "b4ade44eef7d6d683f281de5a903f7fcb89e549482a11f46f18be5ac1a0c4165",
    "f390579d7e1c6729693ff13fec78246e7a345c1b1ccbe6e08da53dffca3928de"
  ],
  "./staff_admin.js": [
    "3c224e5d1e051a051d834dc4671270198e7afb747b42a0b5a14ac002817ed39f",
    "db9eabbaec7cd407ebbcc2580687acc5913996f215992e5a556a0af85f498852"
  ],
  "./terms.html": [
    "211e49922071051c1a2df1f6eea1128b8f25962d6315f5c15589def5c3cec863",
    "65d0322bfb0d692e83417bb0b1d4ef9b304ba0605a822a0072f5b65245c7a14c"
  ],
  "./theme.js": [
    "97666500d6c405a3c61c3a54005e177fd965b442136c9600cc0a391427964eca",
    "b8f2a37c6dd7d89a0b1d5a209260cbb46157e0786deb46c52cfb89106ce4bf17"
  ],
  "./tokushoho.html": [
    "8bc959f23b45613bfb12d851c55c103116ad36d1aa0ef75b6389b9df2649708d",
    "c04a16268ab107d24efa43d214f22ab053e8b705bd889d1343e1cbe4c61700b9"
  ],
  "./user_detail.html": [
    "b48e97549ff3d9dafe0d6bb6dd7f71b71f143239e06f558868b10561048c48a4",
    "9f80c24589a146968c0ba9459c56a4a24fcb49def049ba88a891a21dc661d0dc"
  ],
  "./user_fav_shop_edit.html": [
    "9f0beb11714f2aecf644c996282f1dd71aa85e0535f9ff408bdcd6ad1df24287",
    "486e1ec4e6b15248841e8035e44849cb749ba46106a749f4bd08bbd241568184"
  ],
  "./user_fav_shops.html": [
    "2d8a97cf5a733afb169977635809287d3ab83ad1308ed370e2a469c3ef11edeb",
    "2419b9f169ec4398b79b7d5e588e4f786aa187ec833f482f93fa168341cfbdcd"
  ],
  "./user_history.html": [
    "c99802d7ee4ff35f2afc03b585491a87241fafdf92ae060b388bb79d48d487dc",
    "d0c86fdc659c4d7e1d54ff3a8ca46e312605bb9d29dc952fda4349edadd2bb2c"
  ],
  "./user_home.html": [
    "e9e80abf290a0b5355ca42d890674799ae8f4c442b2ddfd5bd4dcf723ffa036c",
    "e18ec61272820346230d8dbd5148402f1d7a286fff8f07c1c3a4650e516a8b0c"
  ],
  "./user_inspection.html": [
    "f558c677a8c8347f3f2c3606e7754e7c0154a5523bfa96ebb8c414f2a9f51187",
    "089a31ebbd1505ac14dec5655b9c7280ec49f2d1ed3d0b17abe3d1b5c5a93903"
  ],
  "./user_inspection_history.html": [
    "75d833940a43253a5e737594d0f1a9127be6fea7b24ee7802c17d5c7a11060f4",
    "454e1f8adbeabc236d23bcf0c53c230b7e48fb50ec5ef1bcb6d9bf33d1749665"
  ],
  "./user_line_callback.html": [
    "d4097d3e9209455477be6ac25501bfdafec82bbb5d08bc777e91f746ed0b41a2",
    "85f8e7bb93f9e50c526ea06ed8ecbe7de6ea9877421935ce40ae21746e101f91"
  ],
  "./user_login.html": [
    "565126a078a1dc55723eba50c097af2159f2af2e35351d7269a8ca4624f26013",
    "4da05a5938a61de9021337f35748e2d9f14747dcd35decaec752494f437d0104"
  ],
  "./user_mypage.html": [
    "9634693a51924af3fc6fa92548eaad67b9e10036fb83f382cf4d0e7a1910cad4",
    "59b7cc1a2a067079d1405f825a5d06f631478e2a8e1e919ca79bf603a5907f3e"
  ],
  "./user_past_vehicles.html": [
    "ff9dfca98d5aa03d6b544c7c13c59d2cd38f596ee83ae0dd674f6fddb0c99af7",
    "a2f71de4a48820648ae0c992ae88e8a1e00d61a35e4617cc14ebfb109b4ffb90"
  ],
  "./user_sub_invite_accept.html": [
    "a76e61d707b07513e3b317cd42ab7d31611822c4a49fd748a3d0b9f7df7bec58",
    "98c11e7aa55358bbe771966cb84f43f348ca3f1ae9030e3a2838be7735240544"
  ],
  "./vehicle_detail.html": [
    "d3f52e0250df921a75c226e46982284a396fdc3f7dd1ad14eec860fb85f0d9a0",
    "49c4071d407927a01b15acbc4f785a4980239f4820f9b1d0dfb115b30a54a6a9"
  ],
  "./vehicle_info.html": [
    "ccda8538163a50074f764d657daa4b2ea3b2b8c5746064a923361eef57d06ecc",
    "187c0e72690cf35f53771e5438000d1611a950ec4217c2526d13c75ba7ad9585"
  ],
  "./vehicles.html": [
    "fca71cb20522ef6cdc4fc39ba35cb6e631f868eaaff7d6793f88f8a9742b5261",
    "16f569749ffa4f902763b5f1851de3d5d51ad506dea9a154ddaf544e3f3193e7"
  ],
  "./vendor/pdfjs/pdf.min.mjs": [
    "410b149eae133506e6c3f2764e95d5d444fa706bbc450d6e63060ea7605c707d",
    "11c8ed9baf31ed90572cffefecf09fca3f6a6a4e17eb5b5fc12a0b4d964a8376"
  ],
  "./vendor/pdfjs/pdf.worker.min.mjs": [
    "094d2c8f779f6bc19d81bca80711748a63b4a95ffa79a5b67f9fcc6cd8c85e3b",
    "b6bc13c22ccd75825e883c049607e658f9a8c21815d167e5c5dca7f1eeb38f50"
  ],
  "./vendor/pdf-lib.min.js": [
    "0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f",
    "e407401e1d27c95af336de6c0583ec048b7decf4b9c3d60f14de0f7b5b0e4ecc"
  ],
  "./vendor/qr/qrcode.js": [
    "18ae399f81182bc9de916e9c77b195df20cc58d6f2d55a62b085a299f1bf1780",
    "4b6133cbb5a13ecdc26cfa897d0daf7bb9b08232032cdd381e82f2baf3653b5f"
  ],
  "./vin-search.js": [
    "9080f6763a29c15f3dcc102df07b185b074babfbbba180348a6bab14b75c8c05",
    "2818fc73715585324cca43bda8dec6745a962b4200ce57115a08ecb2a13a1d71"
  ],
  "./account_withdraw.html": [
    "3049a54a391d4f8dfbd565a7b1816520b496e93e17e1e076e66f77ad8da7033a",
    "178791905f9a1b8e44fa1691a94a7b318378c121109cf80a90cda629f16e1ab9"
  ],
  "./user_detail.htm": [
    "59ab028b1fe4f8c0ff7670c0478ce731a1464adddfbf4a6b4bb37560d239138f",
    "40885cb798ed1c6565ecbb9ec0c8de09d33f0a2dabc43567473c5f4e3417585a"
  ],
  "./ring-vehicle-sync.js": [
    "6d636ff63ef507ae23c3ab829816fd98065967f5b3609c141ee9a830201b2831",
    "cc6c3ba54f02366fe64254ce4d5e62a2965359ed04a07bca22c757a5bf50ed9a"
  ]
};
const PRECACHE_KEYS = PRECACHE_URLS.map(url => new URL(url, self.location.href).href);

async function fetchWithTimeout(req, ms) {
  const controller = new AbortController();
  let timer;
  try {
    return await Promise.race([
      fetch(req, { signal: controller.signal }),
      new Promise((_, reject) => {
        timer = setTimeout(() => { controller.abort(); reject(new Error('TIMEOUT')); }, ms || 8000);
      })
    ]);
  } finally { clearTimeout(timer); }
}

async function verifyReleaseResponse(url, response) {
  if (!response || !response.ok || response.type === 'opaque') throw new Error('PRECACHE_FAILED: ' + url);
  const key = './' + (new URL(url, self.location.href).pathname.slice(new URL('./', self.location.href).pathname.length) || 'index.html');
  const expected = RELEASE_SHA256[key];
  if (expected) {
    const bytes = await response.clone().arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const actual = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
    if (!(Array.isArray(expected) ? expected.includes(actual) : actual === expected)) throw new Error('RELEASE_MISMATCH: ' + key);
  }
}

async function verifyPrecache(cache) {
  for (const url of PRECACHE_URLS) await verifyReleaseResponse(url, await cache.match(url));
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE_NAME);
      for (const url of PRECACHE_URLS) {
        // Reload bypasses HTTP max-age. Bound body reading/cache.put too (not just response headers).
        const controller = new AbortController();
        let timer;
        try {
          await Promise.race([
            (async () => {
              const response = await fetch(new Request(url, { cache: 'reload', signal: controller.signal }));
              await verifyReleaseResponse(url, response);
              if (controller.signal.aborted) throw new Error('TIMEOUT');
              await cache.put(url, response);
            })(),
            new Promise((_, reject) => {
              timer = setTimeout(() => { controller.abort(); reject(new Error('PRECACHE_TIMEOUT: ' + url)); }, 15000);
            })
          ]);
        } finally { clearTimeout(timer); }
      }
      await verifyPrecache(cache);
      // Never replace a working worker until its replacement is complete.
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(CACHE_NAME);
      throw error; // rejecting install keeps the current worker + cache alive
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await verifyPrecache(await caches.open(CACHE_NAME));
    const names = await caches.keys();
    await Promise.all(names.filter(name => /^car-nappy-v/.test(name) && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Precached release files are immutable. Background refresh of individual shell files
  // would combine a new HTML with old JS/CSS while another worker is still installing.
  let releaseKey = PRECACHE_KEYS.includes(url.href) ? url.href : null;
  if (!releaseKey && req.mode === 'navigate') {
    const pageKey = new URL(url.pathname, url.origin).href;
    if (PRECACHE_KEYS.includes(pageKey)) releaseKey = pageKey;
  }
  if (releaseKey) {
    event.respondWith(caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(releaseKey);
      if (cached) return cached;
      // Cache eviction: only refill from matching release content, never from an older bundle.
      try {
        const response = await fetchWithTimeout(new Request(releaseKey, { cache: 'reload' }));
        await verifyReleaseResponse(releaseKey, response);
        await cache.put(releaseKey, response.clone());
        return response;
      } catch (_) {
        if (req.mode === 'navigate') return (await cache.match(OFFLINE_URL)) || Response.error();
        return Response.error();
      }
    }));
    return;
  }
  // Only this pinned PDF.js pair may share queryless precache entries.
  // A different version or unrelated query must never use these entries.
  const pdfBase = new URL('./vendor/pdfjs/', self.location.href);
  const pdfCanonical = url.origin === pdfBase.origin &&
    (url.pathname === pdfBase.pathname + 'pdf.min.mjs' || url.pathname === pdfBase.pathname + 'pdf.worker.min.mjs') &&
    url.searchParams.get('v') === '4.2.67' &&
    Array.from(url.searchParams.keys()).every(k => k === 'v' || k === 'ringtry');
  if (pdfCanonical) {
    const key = new URL(url.pathname, url.origin).href;
    event.respondWith(caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(key);
      if (cached) return cached;
      const res = await fetch(req);
      if (res && res.ok) await cache.put(key, res.clone());
      return res;
    }));
    return;
  }
  const isAppShell = url.origin === self.location.origin &&
    /\.(html|js|mjs|css|json)$/.test(url.pathname);

  if (isAppShell) {
    event.respondWith(
      caches.open(CACHE_NAME).then(function (cache) {
        return cache.match(req).then(function (cached) {
          var networkUpdate = fetchWithTimeout(req, req.mode === "navigate" ? 5000 : 8000)
            .then(function (res) {
              if (res && res.ok) {
                return cache.put(req, res.clone()).then(function () { return res; });
              }
              return res;
            })
            .catch(function () { return null; });

          if (cached) {
            // iOS Safari terminates the worker after respondWith unless the refresh is kept alive.
            event.waitUntil(networkUpdate);
            return cached;
          }

          return networkUpdate.then(function (res) {
            if (res) return res;
            if (req.mode === "navigate") {
              return cache.match(OFFLINE_URL);
            }
            throw new Error("offline");
          });
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (cached) { return cached || fetch(req); })
  );
});
