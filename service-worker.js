const CACHE_NAME = "car-nappy-v68r9-preview-fix6";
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
  "./common.css?v=20261209-v68r9-preview-fix6",
  "./app.js?v=20261209-v68r9-preview-fix6",
  "./owner-platform.js?v=20261209-v68r9-preview-fix6",
  "./vendor/qr/qrcode.js?v=20261209-v68r9-preview-fix6",
  "./owner-platform-ui.js?v=20261209-v68r9-preview-fix6",
  "./gemini-ocr.js?v=20261209-v68r9-preview-fix6",
  "./staff_admin.js?v=20261209-v68r9-preview-fix6",
  "./vin-search.js?v=20261209-v68r9-preview-fix6",
  "./fleet-check-sheet.css?v=20261209-v68r9-preview-fix6",
  "./fleet-check-sheet.js?v=20261209-v68r9-preview-fix6",
  "./fleet-check-sheet-pdf.js?v=20261209-v68r9-preview-fix6",
  "./rental-fleet.css?v=20261209-v68r9-preview-fix6",
  "./rental-fleet.v61.js?v=20261209-v68r9-preview-fix6",
  "./theme.js?v=20261209-v68r9-preview-fix6",
  "./ring-vehicle-sync.js?v=20261209-v68r9-preview-fix6"
];

// Hash the exact response bytes. The release manifest admits only the approved LF/CRLF byte sequences.
// Changing these files requires new hashes AND a new CACHE_NAME.
// Both bare URLs (already-open pages) and versioned URLs must contain the same release bytes.
const RELEASE_SHA256 = {
  "./admin_dashboard.html": [
    "f1beca00fa859fa80460286548c6a2efde2be4060daec84d17aed2aefb66e6a0",
    "14351788ea0e097f56de7bd1c4ea25b8bd72833d09abd0f27dd717889d63c868"
  ],
  "./app.js": [
    "c5c190c3e62438af20c8acd4db900dbd13e2cd740b45bd414641ba93f24065b3",
    "03eeeb7843d6316584fcbf23fcd107ea18f7e930b7edafa534286d7bb320a19b"
  ],
  "./biz_register.html": [
    "9fb241cf3df792a4776375177c345f9bba2534dfc2b2f60e35e95399cfc832df",
    "dc810e594baee5eed7ae10723f56213d79510ecbfef4bcac028b886ee9fbd51e"
  ],
  "./car_add.html": [
    "425d0e7ca5c6b6d82459cc7b65a719a90bd9971b939f7302389d35dca2843518",
    "942c8d4a2b2ccb572c86577e2e1593b6c5c68b6ba01a896dc5d93f556ef806b1"
  ],
  "./car-add-date.js": [
    "4458b2a5c43b9e5738b06441e53bdc187ad1cc4a666709fc98e980193dac8257",
    "75a157f6b047cdcf356d5381aa9eb56a64b7cae63d095b37f4c4a061e19db1af"
  ],
  "./change_password.html": [
    "840cb0fce2544833f82d724826a251b230cbfe87c2076b646fadfb0d357e575d",
    "dbc3451f8749d0d5f14942a7c1105bf4a65ad8b2b619597501dcdc05fb2b05ae"
  ],
  "./common.css": [
    "5e69cb40f769b5304ca740f17297eec2f1a411728201f772ebde1cfb19a77cfa",
    "999a85b571f8d2231945f91f695d2ad7a650ce22760d4a20eeb532fd707fa01b"
  ],
  "./contact.html": [
    "38e028484183d9a095d981bc41795c1e434fca89e2a1beabc0de7ad3984ea50b",
    "60b4b51ac9f8934d212b7d739cb6e4ca81e9d77b8632420fce05ac004be72040"
  ],
  "./daily_history.html": [
    "73977ebe6cc0f4feabeff833d16c77cd113b296119a223c21f2ed55c185a5dad",
    "e5fc0cf21d04e5968b8510005e356bba55d4024e9a991551779a6d8f8a9bec52"
  ],
  "./daily_history_detail.html": [
    "feee4c894bc93b33e716316d5635f425cc5059a34b027d52e82832512a758ac2",
    "8f4e1f1160879eae627aa3ef1bddc815a4004473af7c349bc6558f97cb7fcb6e"
  ],
  "./dealer_admin.html": [
    "f67dc19da47484281f206c851b705c79c7dd2a4ac807f4e6c80941ad67247275",
    "6ed7fd2039224bd9fe41d4a080e0a591ecbe09d18b1bdaa74e48213eb946bb77"
  ],
  "./dealer_home.html": [
    "1976b6baab1747d3f4053ab5bb609fc2e708b15c865f2307c844d1ff960fc19e",
    "7ed977794e6fab8564d8edb3c7840e2454f00d5c1d9ce08e62474e7e9d383af1"
  ],
  "./dealer_info.html": [
    "c1aea158536f2d06d06e71047d6e0b12656fa5c6fbddbcba3aa84f9e44a67cfa",
    "8f73ad0a61afa42aa4b0c62953ca5ce88dd4f208c3f40c305cdbbf5af2227036"
  ],
  "./dealer_input.html": [
    "d474b9b28c7f368dfe84d35c70e5c7039eed425d8e3adf681bb0d86fb59dc014",
    "e3ef55e0df72ff83947588bd3ea7f416514d1e029bb4100faefdf0b41a633b6a"
  ],
  "./demo_preview.html": [
    "b73240435ea02270841dd7a6916e5822298fe44aae4cb4fa7d976ca18f567a67",
    "6f1ea7dcd348a13a9b768f82f33b5f8a3bdb05a702c6d1d08f617d0ef9a55d27"
  ],
  "./detail.html": [
    "767973246f44321d922bb12d1f16005095810c0f97e67b1d30c00b4a19a4f7a1",
    "19e44eb89ebb63606a0e3c7d3201651b85ddf55ec99835bcd927facf25860fbf"
  ],
  "./factory_admin.html": [
    "4358371c98d357991c64d6f9705c74bbd522519be401e6e7d17e701f061dd643",
    "cf59a2c9a6e76c315ac6df44c146530104a9b5bd6879803153858c5e67622918"
  ],
  "./factory_detail.html": [
    "284346ed5d92cb4c702724377fd9c6b0a0def955ee6163adc5b271cacecc4ef2",
    "c973591fb5d0a771d7dd9e83b39977f9e845fa32a5b9a5a65d7755451d0da7ac"
  ],
  "./factory_edit_detail.html": [
    "8872cc5414617abbc934d68a5386bebbfd2a1092e2783287f187bc5eec930cf1",
    "8101dde817d98d10a0260e08aef5592ff1468457821d14efd3e836062bba247e"
  ],
  "./factory_edit_list.html": [
    "93236ecb0b763a416d5e19eb5e988e6480c97c3515554554c2744ad0249ddd5f",
    "b702e93fc8ce2372d3b8062474aadd6b7944bc343e6e889b4b861f23cb41b6e3"
  ],
  "./factory_history.html": [
    "101df5b27b1fa68072ab6a07e0e7ddf3a6ed0ac34a5029a6fc4445a272903aef",
    "ed133f90c22f8e6fad8f2b4fe8d2d192c5d36b1d15a7faa9d86ed1276d3a4ede"
  ],
  "./factory_home.html": [
    "0aba99966d6f0de7328f042093a09ac050ff81e3b1b2ba7c923b7031b7fdbfd6",
    "6cbda1684ec981f41bad6b2967477603fd46ef09171554ee7d62379cb5de57aa"
  ],
  "./factory_info.html": [
    "c4ebc03b9dcfd299fe60b3fed83b894e0f01aeaa605b067e8a963105b30dab46",
    "099fbe6f00ea6cef5b2cbf78dcd86e4deed01f12e507e01fe7f98544326c736e"
  ],
  "./factory_input.html": [
    "4312bb96d266981ef8e66ece28fcd50c240c3cee5cbed021205efceb1319ad13",
    "242671bbd5081cd0b97a3c9ee69c7102ffeba2bde50394d57dc3480c3755ae4a"
  ],
  "./factory_inspection.html": [
    "22a077925906d3f189702689063ab262db6c6acc88f5f856ab7a2d938df6ffd0",
    "1a57266ceed3af97ed1ac3e6862e2b11cc34d4dc4ba1edba1a768caee9bb4ff9"
  ],
  "./factory_search.html": [
    "6a682abd33d60d10481a26399554ba21492cca9c26724c40733236e15108f457",
    "df9ed6b98ee86a8a00293c1beb2274642576feb2abe848f1a19a918198029b40"
  ],
  "./faq.html": [
    "59e3c5aaf8a3f2503dfa03d2e7945c8e65791f77c6503f5d5401b370f89d8d79",
    "3f8897b3628dbcb940423ffc94a16519dda11b7b1ead579d2d20b13431983033"
  ],
  "./fleet_check_sheet.html": [
    "4f3c87d7b049f7dca83dd6be5b47c8886bc51851a70e9ff8f86cd5f659fa8a9d",
    "8652e0101fab14e5eced046a2e1980e814a8d8f8cd5308dc6780c53b22094d0c"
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
    "4edde339f8d52b9745592cd24fcbcfefdbde21e2261be68d4fd02c9d55e0cf25",
    "5204129703a13519c6640effb3e2d4e2aed859744da3898cb56b31e5c1adf431"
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
    "8733b782a18c57f05bbd83364a2da7650b07c681b6828bdd67d330986f0878d5",
    "4d29e465db9ff5e26d1f5dca186a8e3a062ca410ae2a776ebe73e79346b1841e"
  ],
  "./history_detail.html": [
    "d3c563bf089ac2242d250d6aeb83a39c3e1a393d99ed1eb9abe7230c1fab000b",
    "e413ae1f8f7f4d842902ad17375a013fbe24b6a712aea709da2ac73746067cb9"
  ],
  "./history_visibility_settings.html": [
    "6f91729197a4d969af5a521a494cdbad31285a479319e7886f4e7bda45738cdf",
    "a26dcf3d321042445ed1fdd04e6f2e8caa4447c0fbd0cd50117e22937ba538c6"
  ],
  "./index.html": [
    "217add86ab29a08c6e02bd23628eb112b57cf2d8ab4f7ce7a2a9b44cbb644983",
    "590d24f5ad9e922e0d861e3b386f5e5da4d1d3c0dc99caf098d232ee5da71149"
  ],
  "./inspection_biz.html": [
    "019cec809284eb803af5cb7b86c2d0170b4dbc0d02103176d46e28722bb92b05",
    "cc363bbfa058449c20263eeebdabe2d327186f81a85afce5770aa750badd5ef4"
  ],
  "./inspection_user.html": [
    "7249fe6cb2df11ab261bc4b3e2fe1bb090517faa3ae10c61341bfc7c561a6a9c",
    "8ce91d6b2b8c4cd2408e43995011891ccc993b897f5da5e5dd065551845a8c27"
  ],
  "./login.html": [
    "adf220c08a491b2fc2e3cbbf95a2240dd667b6c133a25803f18b89a25376b112",
    "9a0d0dd86d7e2c48e7f36698ef4f9435e246ab8bd4a76328e5e75193cb87f430"
  ],
  "./maintenance_input.html": [
    "143be97fb8d21fb08da520259be6b61bfb302d1ed81f91efd4241c3a8813942a",
    "678b00324eff1d245b3a815b29c56e9bab44a6167ad33a7be9bc9631809f9b08"
  ],
  "./manual.html": [
    "3c411daee2b169febf6e8dd3b57598ddc7381a651c43a52fc4568dd717f372e7",
    "57d4092cbe68e80752d6d409df7b799d6ad7736bd7a007704daf21c85d4d6afc"
  ],
  "./offline.html": [
    "2df1fb3c787a13b477d64e3195b3c7511518e473b3d11aa951278df3866f0596",
    "39295fe4aafc7d1f2abbb90867c1ad5a2dc9e877592d572032ad203a88816456"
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
    "8cc3d0f60fc8d8fb755cf137d9e6b834895ff7ddc00a85738da3d348e0a8df53",
    "9c94c8793cde36e46064b2617bf0c5f9205e50d9b88d190adba4cbc0b517ec3c"
  ],
  "./qr_scan.html": [
    "14bb7c620f8a245029c9d2e60cbc8bbe26dd470de08cba7be6b73c302f47d863",
    "f1bb51caa32ca8a540b2ea3387d740b244487ebd6f8e744c7c09ff14e4b3f791"
  ],
  "./register.html": [
    "4ce0395972384565f58f6b9cc16082df0a7643500cd2c0e0219d106f3e0cbb81",
    "03bcdcf8596eb6a4d9410e87f6bddac4683a5e72bd0fd33c12e244fb652beb21"
  ],
  "./rental_fleet.html": [
    "16be0d55a295e74936a4d93b91e45235b2a4dcc21c044b14ba18b73ad7be4278",
    "4c978588b5ca363267b38172745d02be6838b2269bd2eb37bff7001ec0a5e7d4"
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
    "178eabae78001c234c3c12e2c935c62c5e0f6876eb15b8a0ae027916ba940c31",
    "5ca896be48924d02b30fed2d6471dd706b538ec8ce5f8d37979db31be99ec6fd"
  ],
  "./ring-media-import.js": [
    "640d189cd264ac5b9060719f6eda573680b8c65cd6344e44c158e1aec89dbbea",
    "7d6821ff2bb52c70e2ca52ef2254e297300e3418f1aec160e98cc708d39308a8"
  ],
  "./splash.html": [
    "b6ee3ba2dd936706838fa2a158d00ddd7046fb26af0e430c08bc278a9a6ec710",
    "58a96d606a88306836e76b03a43511563768c0670fea28a3844b0ad815558388"
  ],
  "./staff_admin.js": [
    "3c224e5d1e051a051d834dc4671270198e7afb747b42a0b5a14ac002817ed39f",
    "db9eabbaec7cd407ebbcc2580687acc5913996f215992e5a556a0af85f498852"
  ],
  "./terms.html": [
    "bd8cecfa61d272e6d58cb5b55d31bf0d1a421ca66b859e82158933c14671f360",
    "d92c95fcfc76b47dc55e6ae2d387002a9915073c525bf30c265e1576e1b4db8a"
  ],
  "./theme.js": [
    "97666500d6c405a3c61c3a54005e177fd965b442136c9600cc0a391427964eca",
    "b8f2a37c6dd7d89a0b1d5a209260cbb46157e0786deb46c52cfb89106ce4bf17"
  ],
  "./tokushoho.html": [
    "f3521cbd6418bb744da58448f5706af2356d3829c1124e59bd23b4456ade9a96",
    "eefc88060e2927c1ea312491295fb913b5c686f0483a93d46c485950a49b6013"
  ],
  "./user_detail.html": [
    "24dd6315ed59136dea72481f18beb503737fb40b1e6a3a3da833e9e8bd0c9b89",
    "b507edb84c034b8a784fdb0c55b44099366747615e340ecf443f3cf17fd64925"
  ],
  "./user_fav_shop_edit.html": [
    "5a6c30d9332a8db06a19d1721132bbb21ca5d1164ee69c8e2d6454123dd26e90",
    "8311c35b87ad25c8a589eaf595edd473e57b2fe68cd5d86b58a1d34890694199"
  ],
  "./user_fav_shops.html": [
    "193c4818b992c703186626d64acb6e60083b590762e1d726a7dad3075868d93b",
    "53e9c87f3d0fb1584a354ec7b973b3e2575b2bdf33c547c627f3bb7ed9810f96"
  ],
  "./user_history.html": [
    "d71da0057074b65eda526f49ea3aed030d7a310e326956bf46e79223a3a6c5f1",
    "c138bfd7c934960766221918589e37220e0a13caa7e52d7aa07a46bd135c2c83"
  ],
  "./user_home.html": [
    "814008080f6081c5f43f0d1de522033009d769863ec8bcffff1b1b9bc8250aca",
    "00beb4c2464e20cfdd60d2f6d82cc1c2be96681f64c223ed35e2b85bf2968eab"
  ],
  "./user_inspection.html": [
    "f558c677a8c8347f3f2c3606e7754e7c0154a5523bfa96ebb8c414f2a9f51187",
    "089a31ebbd1505ac14dec5655b9c7280ec49f2d1ed3d0b17abe3d1b5c5a93903"
  ],
  "./user_inspection_history.html": [
    "7a3bf91da928bdb67d0b2bb84fef79ba0b12a24924d83d05532e7e34446de36c",
    "24bbb34c283d5e8f035909bd1f8b7eeaa7661aa1d2d4f6c1d9a9bc3d8099b911"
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
    "803c562d72cbbeb844322e1460f5f99b111ce20047342e631c19e5ca77d099d4",
    "9e584bfaf8dbd55a61e071a0e37edd01d62dc6a754f15e7a1917bc0ed5fa0a26"
  ],
  "./user_past_vehicles.html": [
    "f00e3275f42130c092f123ef2ba62ef5dbbe7d30a6dc33c89332430077c83ce5",
    "bd493c9abadfecec60aca326093b429d2359a77bfc8120292c723984ab99b89e"
  ],
  "./user_sub_invite_accept.html": [
    "79367fd294454b251355f49b976dfc714874345c93a6ab99eb6220e57310c19c",
    "233e7758abd785e648373dd6b9353668e4a0c51ccb56cefb0751b50979bf8cb6"
  ],
  "./vehicle_detail.html": [
    "25002f8238de93d2df1efbd68d0ca863b247fc7d56979933a808c7c4e8415f71",
    "cfd4bfe6210267676d5142eb9417cc30109a148f532e8ac1eaa5e35b716b49e8"
  ],
  "./vehicle_info.html": [
    "ef4ce5e94016074e66aa259fae7c88a9fbc261500819e66a63ff13875aa62b6b",
    "f5bdbc8d689e14fa44c315742638b7df28cfa0f159575598102f150b6073aa7f"
  ],
  "./vehicles.html": [
    "e0be86e7152222b2c103009c0bc0e25e9a75ed4953c7df4eaf2d60afb0674dee",
    "79a62994d8e939843e23000840c6386d15f05091b2e8979511306e2fbfd4d37e"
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
    "96dab381b7156908c593185737ac74f19740abc613239ce25e366e2f2cdefd91",
    "559aac4f2c4d2ce63c13a7db0378abd2e3b3dbac4ba0b5d402a06cab60a3ef92"
  ],
  "./user_detail.htm": [
    "3472934da0e179f4c554b9cd0137941824969d219fc002c64615efb23ef2ab45",
    "8152d180e6a098b0e1dd704cab5b8d2371d9c3f397dc9982f6d2e89c2d11b68d"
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
