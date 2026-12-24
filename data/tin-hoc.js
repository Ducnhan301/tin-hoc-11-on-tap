window.examData = [
  {
    id:"tin-1", subject:"Tin học", semester:1, title:"Đề 1", updatedAt:"2026-12-23",
    questions: [
      {
        id: 'm1', type: 'mcq', section: 'Phần I', topic: 'Hệ điều hành',
        prompt: 'Phát biểu nào sau đây đúng khi nói về lịch sử phát triển và đặc điểm của hai hệ điều hành thông dụng cho máy tính cá nhân (PC)?',
        options: [
          'Windows là hệ điều hành nguồn mở phát triển từ nhân Linux năm 1991.',
          'Windows phát triển từ hệ điều hành dòng lệnh MS-DOS sang giao diện đồ họa, là phần mềm thương mại.',
          'Linux là hệ điều hành thương mại độc quyền do hãng Microsoft phát triển.',
          'Cả Windows và Linux đều yêu cầu trả phí bản quyền mới được cài đặt và sử dụng.'
        ], answer: 1,
        explain: 'Windows phát triển từ MS-DOS sang giao diện đồ họa và là phần mềm thương mại.'
      },
      {
        id: 'm2', type: 'mcq', section: 'Phần I', topic: 'Hệ điều hành di động',
        prompt: 'Đặc điểm nổi bật nào thuộc về các hệ điều hành thông dụng cho thiết bị di động như Android và iOS?',
        options: [
          'Chỉ hỗ trợ thao tác nhập lệnh bằng bàn phím rời, không hỗ trợ màn hình cảm ứng.',
          'Không có khả năng kết nối mạng không dây như Wi-Fi hay mạng di động.',
          'Giao diện tối ưu cho màn hình cảm ứng, quản lí tiết kiệm pin và tích hợp kho ứng dụng trực tuyến.',
          'Chỉ hoạt động trên máy tính để bàn có cấu hình phần cứng cao.'
        ], answer: 2,
        explain: 'Android và iOS tối ưu cho cảm ứng, mức tiêu thụ pin và kho ứng dụng.'
      },
      {
        id: 'm3', type: 'mcq', section: 'Phần I', topic: 'Thư điện tử',
        prompt: 'Hiện nay có hai hình thức sử dụng thư điện tử phổ biến nào?',
        options: [
          'Webmail trên trình duyệt web và Email Client cài đặt trên thiết bị.',
          'Thư nội bộ LAN Mail và thư chuyển phát nhanh Express Mail.',
          'Thư văn bản thuần túy và thư đa phương tiện.',
          'Thư miễn phí Free Mail và thư mạng xã hội Social Mail.'
        ], answer: 0,
        explain: 'Hai hình thức thông dụng là Webmail và phần mềm Email Client.'
      },
      {
        id: 'm4', type: 'mcq', section: 'Phần I', topic: 'Địa chỉ email',
        prompt: 'Địa chỉ thư điện tử nào sau đây được viết đúng quy tắc?',
        options: ['minh.anh11a2@gmail.com', 'minh anh@gmail.com', 'minh.anh@@gmail.com', 'minh.anh@gmailcom'],
        answer: 0,
        explain: 'Địa chỉ hợp lệ có một kí tự @, không có khoảng trắng và tên miền có dấu chấm.'
      },
      {
        id: 'm5', type: 'mcq', section: 'Phần I', topic: 'Địa chỉ email',
        prompt: 'Vì sao địa chỉ thư điện tử hoang_nam@school edu.vn không hợp lệ?',
        options: [
          'Vì phần tên đăng nhập có chứa dấu gạch dưới (_).',
          'Vì phần tên miền sau kí tự @ có chứa khoảng trắng.',
          'Vì phần tên miền có đuôi .vn thay vì .com.',
          'Vì tên đăng nhập không viết hoa chữ cái đầu.'
        ], answer: 1,
        explain: 'Địa chỉ thư điện tử không được chứa dấu cách.'
      },
      {
        id: 'm6', type: 'mcq', section: 'Phần I', topic: 'Tài khoản email',
        prompt: 'Khi đăng kí tạo một tài khoản thư điện tử mới, thao tác nào bắt buộc để phân biệt tài khoản của em với người khác?',
        options: [
          'Nhập chính xác địa chỉ nhà riêng và số căn cước công dân.',
          'Chọn một tên đăng nhập duy nhất, chưa trùng với tài khoản đã tồn tại.',
          'Cài đặt phần mềm Microsoft Outlook trước khi đăng kí.',
          'Kết nối máy tính với máy in để in phiếu xác nhận tài khoản.'
        ], answer: 1,
        explain: 'Tên đăng nhập phải là duy nhất trên hệ thống.'
      },
      {
        id: 'm7', type: 'mcq', section: 'Phần I', topic: 'Phần mềm',
        prompt: 'Điểm khác biệt cơ bản giữa phần mềm nguồn mở và phần mềm miễn phí (freeware) là gì?',
        options: [
          'Phần mềm nguồn mở phải trả phí mua bản quyền, còn phần mềm miễn phí không mất tiền.',
          'Phần mềm nguồn mở công khai mã nguồn để người dùng xem, sửa đổi và chia sẻ theo giấy phép; freeware miễn phí nhưng đóng mã nguồn.',
          'Phần mềm nguồn mở chỉ chạy trên Internet, còn phần mềm miễn phí phải cài đặt vào ổ cứng.',
          'Phần mềm miễn phí có độ bảo mật cao hơn vì không ai được phép sử dụng.'
        ], answer: 1,
        explain: 'Nguồn mở cho phép xem và sửa mã nguồn theo giấy phép; freeware thường chỉ miễn phí sử dụng.'
      },
      {
        id: 'm8', type: 'mcq', section: 'Phần I', topic: 'Bảng tính trực tuyến',
        prompt: 'Để sử dụng Google Sheets soạn bảng điểm nhóm, người dùng cần làm gì?',
        options: [
          'Tải bộ cài đặt định dạng .exe về máy tính và cài đặt ngoại tuyến.',
          'Mua đĩa CD bản quyền và nhập mã kích hoạt trên Windows.',
          'Mở trình duyệt có kết nối Internet, đăng nhập tài khoản Google và tạo trang tính mới trên Google Drive.',
          'Cài đặt bộ OpenOffice Calc trên điện thoại thông minh.'
        ], answer: 2,
        explain: 'Google Sheets là ứng dụng trực tuyến, sử dụng qua trình duyệt và tài khoản Google.'
      },
      {
        id: 'm9', type: 'mcq', section: 'Phần I', topic: 'Thiết bị phần cứng',
        prompt: 'Để kết nối màn hình với thân máy và truyền tín hiệu hình ảnh, ta thường dùng cổng và cáp nào?',
        options: ['HDMI (hoặc VGA).', 'Audio 3.5 mm.', 'Cổng nguồn AC 220V.', 'Cổng thẻ nhớ SD.'],
        answer: 0,
        explain: 'HDMI và VGA là các chuẩn kết nối tín hiệu hình ảnh.'
      },
      {
        id: 'm10', type: 'mcq', section: 'Phần I', topic: 'Thông số thiết bị',
        prompt: 'Điện thoại có màn hình 6.7 inch, CPU 3.2 GHz, RAM 8 GB, bộ nhớ trong 256 GB và camera 50 MP. Giải thích nào sau đây sai?',
        options: [
          '6.7 inch là độ dài đường chéo của màn hình.',
          '3.2 GHz là tốc độ xung nhịp của bộ xử lí CPU.',
          '8 GB là dung lượng lưu trữ lâu dài toàn bộ ảnh và video của máy.',
          '50 MP cho biết độ phân giải của camera.'
        ], answer: 2,
        explain: 'RAM là bộ nhớ tạm; bộ nhớ trong 256 GB mới dùng để lưu trữ lâu dài.'
      },
      {
        id: 'm11', type: 'mcq', section: 'Phần I', topic: 'SQL · Truy vấn',
        prompt: 'Trong truy vấn SQL <code>SELECT HoTen, Lop FROM HOC_SINH WHERE GioiTinh = \'Nữ\';</code>, các trường cần lấy và bảng chứa chúng lần lượt là gì?',
        options: [
          'Trường GioiTinh; thuộc bảng HOC_SINH.',
          'Trường HoTen, Lop; thuộc bảng HOC_SINH.',
          'Trường HoTen, Lop, GioiTinh; thuộc bảng Nữ.',
          'Tất cả các trường (*); thuộc bảng HOC_SINH.'
        ], answer: 1,
        explain: 'SELECT nêu các trường cần lấy; FROM nêu bảng HOC_SINH.'
      },
      {
        id: 'm12', type: 'mcq', section: 'Phần I', topic: 'SQL · Cập nhật',
        prompt: 'Muốn tăng thêm 2 cuốn vào số lượng hiện có của sách mã SH05 trong bảng SACH, dùng nhóm lệnh nào?',
        options: [
          'Tạo lập cấu trúc bảng bằng CREATE TABLE.',
          'Truy xuất dữ liệu bằng SELECT ... FROM.',
          'Cập nhật dữ liệu bằng UPDATE ... SET ... WHERE.',
          'Xóa dữ liệu bằng DELETE FROM ... WHERE.'
        ], answer: 2,
        explain: 'UPDATE ... SET ... WHERE sửa giá trị bản ghi thỏa điều kiện.'
      },
      {
        id: 'm13', type: 'mcq', section: 'Phần I', topic: 'SQL · Kiểu dữ liệu',
        prompt: 'Bảng HOC_SINH cần MaHS đúng 6 kí tự làm khóa chính, HoTen tối đa 50 kí tự và DiemTB có phần thập phân. Khai báo nào phù hợp nhất?',
        options: [
          'CREATE TABLE HOC_SINH (MaHS CHAR(6) PRIMARY KEY, HoTen VARCHAR(50), DiemTB REAL);',
          'CREATE TABLE HOC_SINH (MaHS INT PRIMARY KEY, HoTen CHAR(50), DiemTB INT);',
          'CREATE DATABASE HOC_SINH (MaHS VARCHAR(6), HoTen DATE, DiemTB BOOLEAN);',
          'CREATE TABLE HOC_SINH (MaHS CHAR(6), HoTen INT PRIMARY KEY, DiemTB TIME);'
        ], answer: 0,
        explain: 'CHAR(6) hợp với mã cố định, VARCHAR(50) với họ tên và REAL với số thập phân.'
      },
      {
        id: 'm14', type: 'mcq', section: 'Phần I', topic: 'SQL · Khóa ngoài',
        prompt: 'Cho bảng LOP(MaLop, TenLop) có khóa chính MaLop. Cú pháp nào thiết lập MaLop ở bảng HOC_SINH làm khóa ngoài tham chiếu đến bảng LOP?',
        options: [
          'PRIMARY KEY (MaLop) REFERENCES LOP(MaLop)',
          'FOREIGN KEY (MaLop) REFERENCES LOP(MaLop)',
          'INNER JOIN LOP ON HOC_SINH.MaLop = LOP.MaLop',
          'ALTER TABLE LOP ADD FOREIGN KEY (MaHS)'
        ], answer: 1,
        explain: 'Cú pháp khóa ngoài dùng FOREIGN KEY (...) REFERENCES bảng(khóa chính).'
      },
      {
        id: 'm15', type: 'mcq', section: 'Phần I', topic: 'SQL · Xóa dữ liệu',
        prompt: 'Câu lệnh nào xóa các bản ghi có năm xuất bản trước năm 2000 khỏi bảng SACH?',
        options: [
          'DELETE FROM SACH WHERE NamXB < 2000;',
          'DELETE SACH SET NamXB < 2000;',
          'UPDATE SACH DELETE NamXB < 2000;',
          'REMOVE FROM SACH WHERE NamXB < 2000;'
        ], answer: 0,
        explain: 'DELETE FROM tên_bảng WHERE điều_kiện xóa các bản ghi khớp điều kiện.'
      },
      {
        id: 'm16', type: 'mcq', section: 'Phần I', topic: 'SQL · Kết nối bảng',
        prompt: 'Hai bảng NHAC_SI(Aid, TenNS) và BAN_NHAC(Mid, Aid, TenBN). Câu lệnh nào lấy tên nhạc sĩ và bản nhạc của Trịnh Công Sơn, sắp xếp tên bản nhạc tăng dần?',
        options: [
          'SELECT TenNS, TenBN FROM NHAC_SI INNER JOIN BAN_NHAC ON NHAC_SI.Aid = BAN_NHAC.Aid WHERE TenNS = \'Trịnh Công Sơn\' ORDER BY TenBN ASC;',
          'SELECT TenNS, TenBN FROM NHAC_SI, BAN_NHAC WHERE TenNS = \'Trịnh Công Sơn\' ORDER BY TenBN DESC;',
          'SELECT * FROM BAN_NHAC WHERE TenNS = \'Trịnh Công Sơn\' ORDER BY TenBN ASC;',
          'UPDATE BAN_NHAC SET TenNS = \'Trịnh Công Sơn\' ORDER BY TenBN ASC;'
        ], answer: 0,
        explain: 'Dùng INNER JOIN để nối Aid, WHERE để lọc nhạc sĩ và ORDER BY TenBN ASC để sắp xếp tăng dần.'
      },
      {
        id: 't1', type: 'tf', section: 'Phần II', topic: 'An toàn số',
        prompt: 'An nhận tin nhắn từ tài khoản mạng xã hội của bạn thân nhờ chuyển gấp 2 triệu đồng vào số tài khoản lạ, kèm đường link đăng nhập ngân hàng để nhận quà. Tích các nhận định đúng.',
        statements: [
          { text: 'Tình huống có dấu hiệu chiếm đoạt tài khoản người quen và tấn công giả mạo (phishing).', correct: true },
          { text: 'An nên tránh nhấp link lạ, không đưa mật khẩu hay OTP cho ai và bật xác thực hai yếu tố (2FA).', correct: true },
          { text: 'Thấy bài viết giật gân chưa rõ nguồn gốc thì chia sẻ ngay để cảnh báo là hành vi có trách nhiệm.', correct: false },
          { text: 'Email công việc có tiêu đề rõ, lời chào lịch sự và chữ kí thể hiện văn hóa giao tiếp số.', correct: true }
        ],
        explain: 'Nhận định c sai: chia sẻ thông tin chưa kiểm chứng có thể tiếp tay lan truyền tin giả.'
      },
      {
        id: 't2', type: 'tf', section: 'Phần II', topic: 'Cơ sở dữ liệu',
        prompt: 'Trường THPT xây dựng hệ thống quản lí thư viện để lưu thông tin người đọc và sách mượn. Tích các nhận định đúng.',
        statements: [
          { text: 'Trong bảng CSDL quan hệ, mỗi cột là một thuộc tính (trường), mỗi hàng là một bộ (bản ghi).', correct: true },
          { text: 'Phân quyền truy cập và sao lưu định kì giúp bảo mật, bảo đảm an toàn cho hệ CSDL.', correct: true },
          { text: 'Hệ CSDL tập trung lưu dữ liệu phân tán ở nhiều máy chi nhánh nên khó bảo trì và khó nhất quán.', correct: false },
          { text: 'Có thể thiết kế DOC_GIA, SACH và PHIEU_MUON để quản lí thư viện, hạn chế dư thừa dữ liệu.', correct: true }
        ],
        explain: 'Nhận định c mô tả hệ CSDL phân tán. Hệ tập trung lưu dữ liệu ở một máy tính.'
      },
      {
        id: 't3', type: 'tf', section: 'Phần II', topic: 'SQL · Truy vấn dữ liệu',
        prompt: 'Cho KHACH_HANG(MaKH, TenKH, SoDT) và HOA_DON(MaHD, MaKH, NgayLap, TongTien). Xét truy vấn <code>SELECT TenKH, NgayLap, TongTien FROM KHACH_HANG INNER JOIN HOA_DON ON KHACH_HANG.MaKH = HOA_DON.MaKH WHERE TongTien &gt;= 500000;</code>. Tích các nhận định đúng.',
        statements: [
          { text: 'Truy vấn yêu cầu lấy ba trường TenKH, NgayLap và TongTien.', correct: true },
          { text: 'TenKH thuộc HOA_DON, còn TongTien thuộc KHACH_HANG.', correct: false },
          { text: 'Đây là lệnh truy xuất dữ liệu, không làm thay đổi dữ liệu trong bảng.', correct: true },
          { text: 'INSERT INTO KHACH_HANG VALUES (\'KH09\', \'Lê Minh Tâm\', \'0912345678\'); là cách thêm khách hàng mới.', correct: true }
        ],
        explain: 'Nhận định b sai: TenKH thuộc KHACH_HANG, TongTien thuộc HOA_DON.'
      },
      {
        id: 'e1', type: 'essay', section: 'Phần III', topic: 'Hệ cơ sở dữ liệu',
        prompt: 'Trình bày khái niệm Hệ cơ sở dữ liệu, nêu rõ các thành phần cấu thành, rồi kể bốn biện pháp bảo mật và bảo đảm an toàn dữ liệu.',
        answerParts: [
          'Hệ CSDL là hệ thống hoàn chỉnh gồm ',
          { blank: 'cơ sở dữ liệu (CSDL)' }, ', ',
          { blank: 'hệ quản trị CSDL (HQTCSDL)' }, ' và ',
          { blank: 'các phần mềm ứng dụng CSDL' }, ' tương tác với hệ quản trị để hỗ trợ người dùng khai thác thông tin. Bốn biện pháp: ',
          { blank: 'phân quyền truy cập' }, '; ',
          { blank: 'quy định ý thức, trách nhiệm của người dùng và người vận hành' }, '; ',
          { blank: 'lưu biên bản hệ thống để giám sát truy cập' }, '; ',
          { blank: 'đảm bảo an ninh mạng và sao lưu dữ liệu định kì' }, '.'
        ],
        review: "Thử kể tên ba thành phần của hệ CSDL và giải thích vai trò của từng thành phần. Sau đó nêu bốn cách bảo vệ dữ liệu, từ phân quyền đến sao lưu.",
        notes: 'Tự nhớ đủ ba thành phần của hệ CSDL và bốn biện pháp an toàn dữ liệu trước khi mở các từ khóa.'
      },
      {
        id: 'e2', type: 'essay', section: 'Phần III', topic: 'Bản ghi và khóa',
        prompt: 'Bảng HOC_SINH có bốn hàng dữ liệu và các cột HoTen, NgaySinh, GioiTinh, Lop, QueQuan. Hãy nêu số bộ, số thuộc tính, một bản ghi mẫu, rồi xác định khóa một trường và khóa chính phù hợp.',
        answerParts: [
          'Bảng có ',
          { blank: '4 bộ (bản ghi)' }, ' và ',
          { blank: '5 thuộc tính (trường)' }, '. Ví dụ một bản ghi: (Trần Ngọc Hân, 25/08/2009, Nữ, 11A1, Sa Đéc). Trong dữ liệu đã cho, khóa một trường là ',
          { blank: 'NgaySinh' }, ' vì các giá trị đều khác nhau; chọn ',
          { blank: 'NgaySinh làm khóa chính' }, ' vì nhận diện được mỗi hàng và dùng một trường.'
        ],
        review: "Đếm số hàng để xác định số bộ và số cột để xác định số thuộc tính. Khi chọn khóa, kiểm tra xem có hai hàng nào cùng giá trị ở trường đó hay không. NgaySinh chỉ duy nhất trong mẫu đã cho.",
        notes: 'Đề có hai học sinh cùng họ tên, cùng giới tính, cùng lớp hoặc cùng quê; NgaySinh là trường duy nhất có giá trị không trùng trong bảng.'
      },
      {
        id: 'e3', type: 'essay', section: 'Phần III', topic: 'SQL · Tạo bảng và truy vấn',
        prompt: 'CSDL điểm thi có THI_SINH(SBD, HoTen, Lop) với SBD là xâu cố định 6 kí tự, HoTen tối đa 50 kí tự, Lop tối đa 10 kí tự; KET_QUA(SBD, MonThi, DiemThi) với MonThi tối đa 30 kí tự, DiemThi là số thực. Viết lệnh tạo KET_QUA với SBD vừa là khóa chính vừa là khóa ngoài, rồi truy vấn SBD, HoTen, DiemThi của học sinh lớp 11A2 đạt từ 8.0 điểm, sắp xếp điểm giảm dần.',
        answerParts: [
          'Lệnh tạo bảng: ',
          { blank: 'CREATE TABLE KET_QUA' },
          ' với ',
          { blank: 'SBD CHAR(6) PRIMARY KEY' },
          ', MonThi VARCHAR(30), DiemThi REAL và ',
          { blank: 'FOREIGN KEY (SBD) REFERENCES THI_SINH(SBD)' },
          '. Lệnh truy vấn cần ',
          { blank: 'nối hai bảng bằng SBD' },
          ', lọc ',
          { blank: "Lop = '11A2' AND DiemThi >= 8.0" },
          ' và sắp xếp ',
          { blank: 'ORDER BY DiemThi DESC' },
          '.'
        ],
        sqlAnswer: "CREATE TABLE KET_QUA (\n  SBD CHAR(6) PRIMARY KEY,\n  MonThi VARCHAR(30),\n  DiemThi REAL,\n  FOREIGN KEY (SBD) REFERENCES THI_SINH(SBD)\n);\n\nSELECT THI_SINH.SBD, HoTen, DiemThi\nFROM THI_SINH INNER JOIN KET_QUA ON THI_SINH.SBD = KET_QUA.SBD\nWHERE Lop = '11A2' AND DiemThi >= 8.0\nORDER BY DiemThi DESC;",
        review: "Kiểm tra hai vai trò của SBD trong KET_QUA. Khi viết truy vấn, nối hai bảng theo SBD, lọc cả lớp và điểm, rồi dùng DESC để xếp điểm từ cao xuống thấp.",
        notes: 'Lệnh đầu dùng CHAR(6), VARCHAR(30), REAL, PRIMARY KEY và FOREIGN KEY. Lệnh truy vấn nối hai bảng theo SBD, lọc lớp và điểm, rồi sắp xếp DESC.'
      }

    ]
  },
  {
    "id": "tin-2",
    "subject": "Tin học",
    "semester": 1,
    "title": "Đề 2",
    "updatedAt": "2026-12-23",
    "questions": [
      {
        "id": "tin-2-mc-01",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Hệ điều hành nào sau đây là phần mềm nguồn mở dùng cho máy tính cá nhân?",
        "options": [
          "Windows 11",
          "macOS",
          "Ubuntu (Linux)",
          "MS-DOS"
        ],
        "answer": 2,
        "explain": "",
        "reviewPrompt": "Hệ điều hành nào sau đây là phần mềm nguồn mở dùng cho máy tính cá nhân?"
      },
      {
        "id": "tin-2-mc-02",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Hệ điều hành nào sau đây được dùng phổ biến trên điện thoại thông minh?",
        "options": [
          "Android",
          "MS-DOS",
          "Windows XP",
          "Ubuntu Server"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "Hệ điều hành nào sau đây được dùng phổ biến trên điện thoại thông minh?"
      },
      {
        "id": "tin-2-mc-03",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Địa chỉ thư điện tử nào sau đây viết đúng?",
        "options": [
          "lan.tran.gmail.com",
          "lan.tran@gmail.com",
          "lan tran@gmail.com",
          "lan@tran@gmail.com"
        ],
        "answer": 1,
        "explain": "A thiếu @, C có dấu cách, D có hai ký tự @.",
        "reviewPrompt": "Địa chỉ thư điện tử nào sau đây viết đúng?"
      },
      {
        "id": "tin-2-mc-04",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Trong địa chỉ hoa.nguyen@yahoo.com, phần “yahoo.com” là gì?",
        "options": [
          "Tên đăng nhập của người dùng",
          "Tên miền của nhà cung cấp dịch vụ thư",
          "Mật khẩu của hộp thư",
          "Tiêu đề của thư"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Trong địa chỉ hoa.nguyen@yahoo.com, phần “yahoo.com” là gì?"
      },
      {
        "id": "tin-2-mc-05",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Khi tạo một tài khoản thư điện tử mới, thông tin nào bắt buộc phải khai báo?",
        "options": [
          "Số tài khoản ngân hàng",
          "Địa chỉ IP của máy tính",
          "Tên máy in",
          "Tên đăng nhập (địa chỉ thư) và mật khẩu"
        ],
        "answer": 3,
        "explain": "",
        "reviewPrompt": "Khi tạo một tài khoản thư điện tử mới, thông tin nào bắt buộc phải khai báo?"
      },
      {
        "id": "tin-2-mc-06",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Khi soạn thư, ô nào dùng để nhập địa chỉ của người nhận chính?",
        "options": [
          "To (Đến)",
          "Subject (Tiêu đề)",
          "Cc",
          "Attach (Đính kèm)"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "Khi soạn thư, ô nào dùng để nhập địa chỉ của người nhận chính?"
      },
      {
        "id": "tin-2-mc-07",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Phát biểu nào sau đây đúng?",
        "options": [
          "Mọi phần mềm miễn phí đều là phần mềm nguồn mở.",
          "Phần mềm nguồn mở có thể được sử dụng, sửa đổi và phân phối lại theo điều khoản của giấy phép.",
          "Phần mềm nguồn mở không có giấy phép sử dụng.",
          "Phần mềm thương mại luôn công bố mã nguồn cho người dùng."
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Phát biểu nào sau đây đúng?"
      },
      {
        "id": "tin-2-mc-08",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Lợi ích nổi bật của việc soạn văn bản bằng một phần mềm chạy trên Internet (ví dụ Google Docs) là gì?",
        "options": [
          "Luôn dùng được đầy đủ khi không có Internet",
          "Chỉ chạy được trên hệ điều hành Windows",
          "Nhiều người có thể cùng chỉnh sửa và tài liệu được lưu trực tuyến",
          "Không cho phép chia sẻ tài liệu"
        ],
        "answer": 2,
        "explain": "",
        "reviewPrompt": "Lợi ích nổi bật của việc soạn văn bản bằng một phần mềm chạy trên Internet (ví dụ Google Docs) là gì?"
      },
      {
        "id": "tin-2-mc-09",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Thông số “màn hình 6,7 inch” của một điện thoại cho biết điều gì?",
        "options": [
          "Độ dài đường chéo màn hình",
          "Chiều rộng màn hình",
          "Độ dày của máy",
          "Độ phân giải màn hình"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "Thông số “màn hình 6,7 inch” của một điện thoại cho biết điều gì?"
      },
      {
        "id": "tin-2-mc-10",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Máy A có RAM 16 GB, máy B có RAM 8 GB, các thông số khác giống nhau. Nhận định nào hợp lý nhất?",
        "options": [
          "Máy A chắc chắn có ổ cứng lớn hơn",
          "Máy A có CPU nhanh hơn",
          "Máy A có màn hình nét hơn",
          "Máy A thường chạy nhiều chương trình cùng lúc mượt hơn"
        ],
        "answer": 3,
        "explain": "",
        "reviewPrompt": "Máy A có RAM 16 GB, máy B có RAM 8 GB, các thông số khác giống nhau. Nhận định nào hợp lý nhất?"
      },
      {
        "id": "tin-2-mc-11",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Phần mềm nào sau đây là một hệ quản trị cơ sở dữ liệu?",
        "options": [
          "Microsoft Word",
          "Google Chrome",
          "MySQL",
          "Paint"
        ],
        "answer": 2,
        "explain": "",
        "reviewPrompt": "Phần mềm nào sau đây là một hệ quản trị cơ sở dữ liệu?"
      },
      {
        "id": "tin-2-mc-12",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Cho bảng SACH(MaSach, TenSach, TacGia, NamXB). Trường nào phù hợp nhất để làm khóa chính?",
        "options": [
          "TenSach",
          "MaSach",
          "TacGia",
          "NamXB"
        ],
        "answer": 1,
        "explain": "tên sách, tác giả, năm xuất bản đều có thể trùng; mã sách là duy nhất.",
        "reviewPrompt": "Cho bảng SACH(MaSach, TenSach, TacGia, NamXB). Trường nào phù hợp nhất để làm khóa chính?"
      },
      {
        "id": "tin-2-mc-13",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Thư viện có hai bảng SACH(MaSach, TenSach, TacGia) và MUON(MaPhieu, MaSach, MaThe, NgayMuon). Để liên kết hai bảng, khóa ngoài trong bảng MUON là:",
        "options": [
          "MaSach, tham chiếu tới khóa chính của SACH",
          "MaPhieu, tham chiếu tới SACH",
          "NgayMuon, tham chiếu tới SACH",
          "TenSach, tham chiếu tới SACH"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "Thư viện có hai bảng SACH(MaSach, TenSach, TacGia) và MUON(MaPhieu, MaSach, MaThe, NgayMuon). Để liên kết hai bảng, khóa ngoài trong bảng MUON là:"
      },
      {
        "id": "tin-2-mc-14",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Cho bảng HOCSINH(MaHS, HoTen, Lop, DiemTin). Câu lệnh nào lấy họ tên các học sinh có điểm Tin từ 8 trở lên?",
        "options": [
          "SELECT DiemTin FROM HOCSINH WHERE HoTen >= 8;",
          "UPDATE HOCSINH SET DiemTin = 8;",
          "SELECT HoTen FROM DiemTin WHERE HOCSINH >= 8;",
          "SELECT HoTen FROM HOCSINH WHERE DiemTin >= 8;"
        ],
        "answer": 3,
        "explain": "lấy đúng trường HoTen, từ đúng bảng HOCSINH, đúng điều kiện.",
        "reviewPrompt": "Cho bảng HOCSINH(MaHS, HoTen, Lop, DiemTin). Câu lệnh nào lấy họ tên các học sinh có điểm Tin từ 8 trở lên?"
      },
      {
        "id": "tin-2-mc-15",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Với bảng HOCSINH ở câu 14, câu lệnh nào sửa điểm Tin của học sinh có mã HS07 thành 9?",
        "options": [
          "UPDATE HOCSINH SET DiemTin = 9;",
          "SELECT DiemTin FROM HOCSINH WHERE MaHS = 'HS07';",
          "UPDATE HOCSINH SET DiemTin = 9 WHERE MaHS = 'HS07';",
          "CREATE TABLE HOCSINH (DiemTin = 9);"
        ],
        "answer": 2,
        "explain": "thiếu WHERE (phương án A) sẽ sửa điểm của mọi học sinh.",
        "reviewPrompt": "Với bảng HOCSINH ở câu 14, câu lệnh nào sửa điểm Tin của học sinh có mã HS07 thành 9?"
      },
      {
        "id": "tin-2-mc-16",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Bảng LOP(MaLop, TenLop) đang có hai lớp 11A1 và 11A2. Bảng HOCSINH(MaHS, HoTen, MaLop) có MaLop là khóa ngoài tham chiếu LOP. Thao tác nào sẽ bị hệ quản trị CSDL từ chối?",
        "options": [
          "Thêm một học sinh mới có MaLop = '11A1'",
          "Thêm một học sinh mới có MaLop = '11A9'",
          "Sửa họ tên của một học sinh",
          "Thêm lớp 11A3 vào bảng LOP"
        ],
        "answer": 1,
        "explain": "lớp 11A9 chưa có trong bảng LOP nên vi phạm ràng buộc khóa ngoài.",
        "reviewPrompt": "Bảng LOP(MaLop, TenLop) đang có hai lớp 11A1 và 11A2. Bảng HOCSINH(MaHS, HoTen, MaLop) có MaLop là khóa ngoài tham chiếu LOP. Thao tác nào sẽ bị hệ quản trị CSDL từ chối?"
      },
      {
        "id": "tin-2-tf-01",
        "type": "tf",
        "section": "Phần II",
        "topic": "Phần II",
        "prompt": "Về ứng xử và an toàn trên mạng:",
        "statements": [
          {
            "text": "Tin nhắn giả danh ngân hàng kèm đường liên kết yêu cầu “xác minh tài khoản” là một dạng lừa đảo phổ biến.",
            "correct": true
          },
          {
            "text": "Bật xác thực hai lớp giúp giảm nguy cơ tài khoản bị chiếm đoạt.",
            "correct": true
          },
          {
            "text": "Bình luận chế giễu ngoại hình người khác trên mạng là chấp nhận được nếu dùng tài khoản ẩn danh.",
            "correct": false
          },
          {
            "text": "Khi nhận một tin chưa được kiểm chứng gây hoang mang trong nhóm lớp, cách làm phù hợp là chia sẻ ngay để mọi người cùng biết.",
            "correct": false
          }
        ],
        "explain": ""
      },
      {
        "id": "tin-2-tf-02",
        "type": "tf",
        "section": "Phần II",
        "topic": "Phần II",
        "prompt": "Trường X xây dựng CSDL quản lí thư viện. Toàn bộ dữ liệu được lưu trên một máy chủ đặt tại phòng thư viện; học sinh tra cứu sách qua mạng nội bộ của trường.",
        "statements": [
          {
            "text": "CSDL là tập hợp dữ liệu có liên quan với nhau, được lưu trữ có tổ chức để khai thác thông tin.",
            "correct": true
          },
          {
            "text": "Đặt mật khẩu và phân quyền để chỉ thủ thư được sửa dữ liệu là một biện pháp bảo mật CSDL.",
            "correct": true
          },
          {
            "text": "Vì học sinh truy cập qua mạng, hệ CSDL của thư viện trường X có kiến trúc phân tán.",
            "correct": false
          },
          {
            "text": "Để lưu thông tin bạn đọc, có thể thiết kế quan hệ BANDOC(MaThe, HoTen, Lop), trong đó mỗi bạn đọc ứng với một bộ (bản ghi).",
            "correct": true
          }
        ],
        "explain": "dữ liệu lưu tại một nơi là kiến trúc tập trung; truy cập qua mạng không làm CSDL thành phân tán"
      },
      {
        "id": "tin-2-tf-03",
        "type": "tf",
        "section": "Phần II",
        "topic": "Phần II",
        "prompt": "CSDL quản lí điểm gồm ba bảng: HOCSINH(MaHS, HoTen, MaLop), MON(MaMon, TenMon) và DIEM(MaHS, MaMon, Diem). Mỗi học sinh có điểm của nhiều môn.",
        "statements": [
          {
            "text": "Để biết họ tên học sinh, cần lấy trường HoTen thuộc bảng HOCSINH.",
            "correct": true
          },
          {
            "text": "Trường TenMon thuộc bảng DIEM.",
            "correct": false
          },
          {
            "text": "Nhập thêm điểm mới cho một học sinh là thao tác cập nhật dữ liệu, không phải tạo lập bảng.",
            "correct": true
          },
          {
            "text": "Trong bảng DIEM, chỉ riêng trường MaHS là đủ để làm khóa chính.",
            "correct": false
          }
        ],
        "explain": "TenMon thuộc bảng MON – một học sinh có nhiều dòng điểm (nhiều môn) nên MaHS bị lặp; khóa chính hợp lí là cặp (MaHS, MaMon)"
      },
      {
        "id": "tin-2-essay-01",
        "type": "essay",
        "section": "Phần III",
        "topic": "Phần III",
        "prompt": "Nêu khái niệm: quan hệ, thuộc tính, bộ và khóa chính trong CSDL quan hệ.",
        "answerParts": [],
        "review": "Nhìn vào một bảng và chỉ ra một thuộc tính, một bộ và khóa chính. Giá trị khóa chính phải duy nhất và không được để trống.",
        "notes": "Câu 1 (1,0 điểm) – mỗi khái niệm đúng 0,25 điểm:\n• Quan hệ: một bảng dữ liệu gồm các hàng và các cột.\n• Thuộc tính (trường): một cột của bảng, mô tả một đặc điểm của đối tượng.\n• Bộ (bản ghi): một hàng của bảng, chứa dữ liệu về một đối tượng.\n• Khóa chính: thuộc tính (hoặc tập thuộc tính) được chọn để phân biệt duy nhất mỗi bộ; giá trị không trùng lặp và không được để trống.",
        "reviewPrompt": "Nêu khái niệm: quan hệ, thuộc tính, bộ và khóa chính trong CSDL quan hệ."
      },
      {
        "id": "tin-2-essay-02",
        "type": "essay",
        "section": "Phần III",
        "topic": "Phần III",
        "prompt": "Cho bảng HOCSINH gồm các bản ghi sau (MaHS – HoTen – MaLop):\nHS01 – Nguyễn Văn An – 11A1;   HS02 – Trần Thị Bình – 11A2;   HS03 – Nguyễn Văn An – 11A2.\na) Giải thích vì sao không nên chọn HoTen làm khóa chính của bảng này.\nb) Có thêm bảng LOP(MaLop, TenLop). Dùng hai bảng LOP và HOCSINH để phân biệt khóa chính với khóa ngoài.",
        "answerParts": [],
        "review": "HS01 và HS03 trùng họ tên nhưng khác MaHS. Hãy chỉ ra vì sao MaLop là khóa chính ở bảng LOP và là khóa ngoài ở bảng HOCSINH.",
        "notes": "Câu 2 (1,0 điểm):\na) (0,5 điểm) Họ tên có thể trùng nhau – ví dụ HS01 và HS03 cùng tên “Nguyễn Văn An” – nên HoTen không phân biệt được mỗi bản ghi (0,25). Nêu được trường thay thế phù hợp là MaHS (0,25).\nb) (0,5 điểm) Khóa chính: MaLop trong LOP và MaHS trong HOCSINH, dùng để phân biệt mỗi bản ghi trong bảng của nó (0,25). Khóa ngoài: MaLop trong HOCSINH, tham chiếu tới khóa chính MaLop của LOP để liên kết học sinh với lớp (0,25).",
        "reviewPrompt": "Cho bảng HOCSINH gồm các bản ghi sau (MaHS – HoTen – MaLop):\nHS01 – Nguyễn Văn An – 11A1;   HS02 – Trần Thị Bình – 11A2;   HS03 – Nguyễn Văn An – 11A2.\na) Giải thích vì sao không nên chọn HoTen làm khóa chính của bảng này.\nb) Có thêm bảng LOP(MaLop, TenLop). Dùng hai bảng LOP và HOCSINH để phân biệt khóa chính với khóa ngoài."
      },
      {
        "id": "tin-2-essay-03",
        "type": "essay",
        "section": "Phần III",
        "topic": "Phần III",
        "prompt": "Một cửa hàng cần quản lí thông tin khách hàng và các đơn hàng của khách.\na) Thiết kế hai bảng KHACHHANG và DONHANG: nêu các trường, chỉ rõ khóa chính của mỗi bảng và khóa ngoài dùng để liên kết.\nb) Viết câu lệnh truy vấn (hoặc mô tả thao tác trên phần mềm đã học) để lấy mã các đơn hàng của khách hàng có mã KH01.",
        "answerParts": [],
        "review": "Một khách hàng có thể đặt nhiều đơn. Mỗi đơn có MaDH riêng và chứa MaKH để liên kết với khách hàng. Khi lọc theo MaKH, trường cần hiển thị là MaDH.",
        "notes": "Câu 3 (1,0 điểm):\na) (0,5 điểm) KHACHHANG(MaKH, HoTen, SoDienThoai, DiaChi), khóa chính MaKH (0,25). DONHANG(MaDH, MaKH, NgayDat, TongTien), khóa chính MaDH, khóa ngoài MaKH tham chiếu KHACHHANG (0,25). Chấp nhận tên trường khác nếu hợp lí và đủ khóa.\nb) (0,5 điểm) Ví dụ SQL: SELECT MaDH FROM DONHANG WHERE MaKH = 'KH01';  Chọn đúng bảng và trường cần lấy (0,25); điều kiện lọc đúng (0,25). Nếu mô tả thao tác trên giao diện: chọn bảng DONHANG, đặt điều kiện MaKH = KH01, hiển thị MaDH – chấm tương đương.",
        "reviewPrompt": "Một cửa hàng cần quản lí thông tin khách hàng và các đơn hàng của khách.\na) Thiết kế hai bảng KHACHHANG và DONHANG: nêu các trường, chỉ rõ khóa chính của mỗi bảng và khóa ngoài dùng để liên kết.\nb) Viết câu lệnh truy vấn (hoặc mô tả thao tác trên phần mềm đã học) để lấy mã các đơn hàng của khách hàng có mã KH01."
      }
    ]
  },
  {
    "id": "tin-3",
    "subject": "Tin học",
    "semester": 1,
    "title": "Đề 3",
    "updatedAt": "2026-12-23",
    "questions": [
      {
        "id": "tin-3-mc-01",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Hệ điều hành Windows do hãng nào phát triển?",
        "options": [
          "Apple",
          "Google",
          "Microsoft",
          "IBM"
        ],
        "answer": 2,
        "explain": "",
        "reviewPrompt": "Hệ điều hành Windows do hãng nào phát triển?"
      },
      {
        "id": "tin-3-mc-02",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Nhân (kernel) Linux, nền tảng của nhiều hệ điều hành nguồn mở, được khởi xướng bởi ai?",
        "options": [
          "Linus Torvalds",
          "Bill Gates",
          "Steve Jobs",
          "Larry Page"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "Nhân (kernel) Linux, nền tảng của nhiều hệ điều hành nguồn mở, được khởi xướng bởi ai?"
      },
      {
        "id": "tin-3-mc-03",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Thư bị hệ thống nghi là thư quảng cáo, lừa đảo thường được tự động đưa vào thư mục nào?",
        "options": [
          "Hộp thư đến (Inbox)",
          "Thư rác (Spam)",
          "Thư đã gửi (Sent)",
          "Thư nháp (Drafts)"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Thư bị hệ thống nghi là thư quảng cáo, lừa đảo thường được tự động đưa vào thư mục nào?"
      },
      {
        "id": "tin-3-mc-04",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Ký hiệu nào bắt buộc phải có trong mọi địa chỉ thư điện tử?",
        "options": [
          "#",
          "&",
          "@",
          "%"
        ],
        "answer": 2,
        "explain": "",
        "reviewPrompt": "Ký hiệu nào bắt buộc phải có trong mọi địa chỉ thư điện tử?"
      },
      {
        "id": "tin-3-mc-05",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Khi soạn thư, ô Cc dùng để làm gì?",
        "options": [
          "Nhập tiêu đề thư",
          "Đính kèm tệp",
          "Nhập mật khẩu",
          "Gửi bản sao của thư cho người nhận khác"
        ],
        "answer": 3,
        "explain": "",
        "reviewPrompt": "Khi soạn thư, ô Cc dùng để làm gì?"
      },
      {
        "id": "tin-3-mc-06",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Thư mục “Thư nháp (Drafts)” chứa loại thư nào?",
        "options": [
          "Thư đã gửi đi",
          "Thư đang soạn nhưng chưa gửi",
          "Thư rác",
          "Thư đã bị xóa"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Thư mục “Thư nháp (Drafts)” chứa loại thư nào?"
      },
      {
        "id": "tin-3-mc-07",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Giấy phép công cộng GNU GPL cho phép người dùng điều gì?",
        "options": [
          "Sử dụng, nghiên cứu, sửa đổi và phân phối lại phần mềm, với điều kiện bản phân phối lại cũng tuân theo GPL",
          "Chỉ được sử dụng, không được sửa đổi",
          "Sửa đổi rồi bán lại mà không cần công bố mã nguồn",
          "Chỉ được dùng thử trong 30 ngày"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "Giấy phép công cộng GNU GPL cho phép người dùng điều gì?"
      },
      {
        "id": "tin-3-mc-08",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Vì sao phần mềm nguồn mở góp phần thúc đẩy sự phát triển của ICT?",
        "options": [
          "Vì phần mềm nguồn mở không bao giờ có lỗi",
          "Vì chỉ chạy được trên máy tính đắt tiền",
          "Vì cấm người dùng sao chép",
          "Vì cộng đồng có thể học hỏi, cải tiến và chia sẻ mã nguồn"
        ],
        "answer": 3,
        "explain": "",
        "reviewPrompt": "Vì sao phần mềm nguồn mở góp phần thúc đẩy sự phát triển của ICT?"
      },
      {
        "id": "tin-3-mc-09",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Thông số “camera 12 MP” của điện thoại cho biết điều gì?",
        "options": [
          "Ống kính dài 12 mm",
          "Ảnh chụp có khoảng 12 triệu điểm ảnh",
          "Quay được 12 khung hình mỗi giây",
          "Phóng to được 12 lần"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Thông số “camera 12 MP” của điện thoại cho biết điều gì?"
      },
      {
        "id": "tin-3-mc-10",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Cổng nào thường được dùng để nối thân máy tính với màn hình?",
        "options": [
          "HDMI",
          "RJ45 (cổng mạng)",
          "Jack âm thanh 3,5 mm",
          "Khe cắm SIM"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "Cổng nào thường được dùng để nối thân máy tính với màn hình?"
      },
      {
        "id": "tin-3-mc-11",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Muốn tạo một bảng mới để lưu thông tin các môn học, ta thực hiện loại thao tác nào?",
        "options": [
          "Cập nhật dữ liệu",
          "Truy xuất dữ liệu",
          "Tạo lập (tạo cấu trúc bảng)",
          "Sao lưu dữ liệu"
        ],
        "answer": 2,
        "explain": "tạo bảng mới là tạo lập cấu trúc, chưa phải cập nhật dữ liệu.",
        "reviewPrompt": "Muốn tạo một bảng mới để lưu thông tin các môn học, ta thực hiện loại thao tác nào?"
      },
      {
        "id": "tin-3-mc-12",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Cho bảng NHANVIEN(MaNV, HoTen, SoCCCD, PhongBan, NgaySinh). Ngoài MaNV, trường nào cũng có giá trị không trùng nhau giữa các nhân viên và có thể làm khóa?",
        "options": [
          "HoTen",
          "SoCCCD",
          "PhongBan",
          "NgaySinh"
        ],
        "answer": 1,
        "explain": "số CCCD của mỗi người là duy nhất; họ tên, phòng ban, ngày sinh đều có thể trùng.",
        "reviewPrompt": "Cho bảng NHANVIEN(MaNV, HoTen, SoCCCD, PhongBan, NgaySinh). Ngoài MaNV, trường nào cũng có giá trị không trùng nhau giữa các nhân viên và có thể làm khóa?"
      },
      {
        "id": "tin-3-mc-13",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Câu lệnh nào tạo bảng LOP với MaLop là khóa chính?",
        "options": [
          "INSERT INTO LOP VALUES ('11A1', 'Lớp 11A1');",
          "SELECT MaLop FROM LOP;",
          "UPDATE LOP SET MaLop = PRIMARY KEY;",
          "CREATE TABLE LOP (MaLop VARCHAR(10) PRIMARY KEY, TenLop VARCHAR(50));"
        ],
        "answer": 3,
        "explain": "",
        "reviewPrompt": "Câu lệnh nào tạo bảng LOP với MaLop là khóa chính?"
      },
      {
        "id": "tin-3-mc-14",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Cho bảng HOCSINH(MaHS, HoTen, MaLop). Câu lệnh nào thêm học sinh mã HS10, tên Lê Minh, lớp 11A1?",
        "options": [
          "INSERT INTO HOCSINH VALUES ('HS10', 'Lê Minh', '11A1');",
          "UPDATE HOCSINH SET MaHS = 'HS10';",
          "SELECT * FROM HOCSINH WHERE MaHS = 'HS10';",
          "CREATE TABLE HOCSINH ('HS10', 'Lê Minh', '11A1');"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "Cho bảng HOCSINH(MaHS, HoTen, MaLop). Câu lệnh nào thêm học sinh mã HS10, tên Lê Minh, lớp 11A1?"
      },
      {
        "id": "tin-3-mc-15",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "CSDL có hai bảng LOP(MaLop, TenLop) và HOCSINH(MaHS, HoTen, MaLop). Muốn biết tên lớp (TenLop) của học sinh HS02, cần dùng bảng nào?",
        "options": [
          "Chỉ bảng HOCSINH",
          "Chỉ bảng LOP",
          "Cả HOCSINH và LOP, liên kết qua MaLop",
          "Không thể biết từ CSDL này"
        ],
        "answer": 2,
        "explain": "TenLop nằm ở bảng LOP, còn biết học sinh thuộc lớp nào phải xem MaLop trong HOCSINH.",
        "reviewPrompt": "CSDL có hai bảng LOP(MaLop, TenLop) và HOCSINH(MaHS, HoTen, MaLop). Muốn biết tên lớp (TenLop) của học sinh HS02, cần dùng bảng nào?"
      },
      {
        "id": "tin-3-mc-16",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Câu lệnh nào chỉ xóa học sinh có mã HS05 khỏi bảng HOCSINH?",
        "options": [
          "DELETE FROM HOCSINH;",
          "DELETE FROM HOCSINH WHERE MaHS = 'HS05';",
          "UPDATE HOCSINH SET MaHS = NULL;",
          "SELECT * FROM HOCSINH WHERE MaHS = 'HS05';"
        ],
        "answer": 1,
        "explain": "thiếu WHERE (phương án A) sẽ xóa toàn bộ học sinh.",
        "reviewPrompt": "Câu lệnh nào chỉ xóa học sinh có mã HS05 khỏi bảng HOCSINH?"
      },
      {
        "id": "tin-3-tf-01",
        "type": "tf",
        "section": "Phần II",
        "topic": "Phần II",
        "prompt": "Về ứng xử và an toàn trên mạng:",
        "statements": [
          {
            "text": "Lời mời làm cộng tác viên “việc nhẹ lương cao” nhưng yêu cầu nộp tiền trước là một dạng lừa đảo phổ biến.",
            "correct": true
          },
          {
            "text": "Dùng chung một mật khẩu cho mọi tài khoản giúp phòng tránh bị chiếm đoạt tài khoản.",
            "correct": false
          },
          {
            "text": "Nhắn tin trong nhóm bằng chữ in hoa toàn bộ kèm nhiều dấu chấm than có thể bị hiểu là đang quát tháo.",
            "correct": true
          },
          {
            "text": "Khi muốn góp ý về bài đăng của bạn, nên nhắn riêng với lời lẽ lịch sự thay vì bình luận công kích công khai.",
            "correct": true
          }
        ],
        "explain": "mật khẩu dùng chung bị lộ thì mọi tài khoản đều bị đe dọa"
      },
      {
        "id": "tin-3-tf-02",
        "type": "tf",
        "section": "Phần II",
        "topic": "Phần II",
        "prompt": "Một chuỗi siêu thị có chi nhánh ở ba tỉnh. Mỗi chi nhánh lưu dữ liệu bán hàng trên máy chủ của mình; các máy chủ được nối mạng và cùng tạo thành một CSDL thống nhất.",
        "statements": [
          {
            "text": "Bảo mật CSDL nhằm ngăn truy cập trái phép và tránh mất mát, sai lệch dữ liệu.",
            "correct": true
          },
          {
            "text": "Trong mô hình quan hệ, mỗi cột của bảng được gọi là một bộ.",
            "correct": false
          },
          {
            "text": "Hệ CSDL của chuỗi siêu thị này có kiến trúc phân tán.",
            "correct": true
          },
          {
            "text": "Để lưu thông tin chi nhánh, có thể thiết kế quan hệ CHINHANH(MaCN, TenCN, Tinh) với MaCN là khóa chính.",
            "correct": true
          }
        ],
        "explain": "cột là thuộc tính (trường), hàng mới là bộ – dữ liệu lưu ở nhiều nơi nối mạng nhưng thống nhất"
      },
      {
        "id": "tin-3-tf-03",
        "type": "tf",
        "section": "Phần II",
        "topic": "Phần II",
        "prompt": "CSDL quản lí sách gồm hai bảng: SACH(MaSach, TenSach, MaTG) và TACGIA(MaTG, TenTG).",
        "statements": [
          {
            "text": "Để biết tên tác giả, cần lấy trường TenTG trong bảng TACGIA.",
            "correct": true
          },
          {
            "text": "Trường MaTG là khóa chính của bảng SACH.",
            "correct": false
          },
          {
            "text": "Câu lệnh SELECT dùng để truy xuất dữ liệu và không làm thay đổi dữ liệu trong bảng.",
            "correct": true
          },
          {
            "text": "Câu lệnh UPDATE SACH SET TenSach = 'Tin học 11'; chỉ sửa tên của một cuốn sách.",
            "correct": false
          }
        ],
        "explain": "khóa chính của SACH là MaSach; MaTG trong SACH là khóa ngoài – không có WHERE nên mọi cuốn sách đều bị đổi tên"
      },
      {
        "id": "tin-3-essay-01",
        "type": "essay",
        "section": "Phần III",
        "topic": "Phần III",
        "prompt": "Vì sao cần bảo mật hệ CSDL? Nêu ba biện pháp bảo mật hệ CSDL.",
        "answerParts": [],
        "review": "Thử ghép mỗi rủi ro với một biện pháp phù hợp. Xác thực giúp kiểm tra danh tính, phân quyền giới hạn thao tác, còn sao lưu giúp khôi phục dữ liệu.",
        "notes": "Câu 1 (1,0 điểm):\n• (0,25) Tầm quan trọng: CSDL thường chứa thông tin quan trọng, riêng tư; cần ngăn truy cập trái phép, tránh lộ lọt, mất mát hoặc bị sửa sai dữ liệu.\n• (0,75) Mỗi biện pháp đúng 0,25, ví dụ: xác thực người dùng (tên đăng nhập, mật khẩu); phân quyền truy cập (ai được xem, ai được sửa); mã hóa dữ liệu; sao lưu định kỳ; ghi nhật ký truy cập. Chấp nhận biện pháp khác đúng theo bài học.",
        "reviewPrompt": "Vì sao cần bảo mật hệ CSDL? Nêu ba biện pháp bảo mật hệ CSDL."
      },
      {
        "id": "tin-3-essay-02",
        "type": "essay",
        "section": "Phần III",
        "topic": "Phần III",
        "prompt": "Lấy ví dụ quản lí thư viện trường học, giải thích các khái niệm: cơ sở dữ liệu, hệ quản trị cơ sở dữ liệu và hệ cơ sở dữ liệu.",
        "answerParts": [],
        "review": "Trong thư viện, phân biệt dữ liệu sách và phiếu mượn, phần mềm quản trị dữ liệu và ứng dụng mượn trả. Ba thành phần này cùng tạo thành hệ CSDL.",
        "notes": "Câu 2 (1,0 điểm):\n• (0,25) CSDL: tập hợp dữ liệu có liên quan với nhau, được lưu trữ có tổ chức để khai thác thông tin – ví dụ dữ liệu về sách, bạn đọc, phiếu mượn của thư viện.\n• (0,25) Hệ quản trị CSDL: phần mềm giúp tạo lập, cập nhật, lưu trữ và khai thác CSDL – ví dụ MySQL, SQL Server.\n• (0,25) Hệ CSDL: gồm CSDL, hệ quản trị CSDL và (theo SGK) các phần mềm ứng dụng khai thác CSDL – ví dụ toàn bộ hệ thống tra cứu, mượn trả sách của thư viện.\n• (0,25) Ví dụ minh họa nhất quán, đúng với bối cảnh thư viện.",
        "reviewPrompt": "Lấy ví dụ quản lí thư viện trường học, giải thích các khái niệm: cơ sở dữ liệu, hệ quản trị cơ sở dữ liệu và hệ cơ sở dữ liệu."
      },
      {
        "id": "tin-3-essay-03",
        "type": "essay",
        "section": "Phần III",
        "topic": "Phần III",
        "prompt": "Phòng y tế trường đã có bảng HOCSINH(MaHS, HoTen, MaLop) và cần ghi lại mỗi lượt học sinh đến khám (ngày khám, lí do).\na) Thiết kế bảng LUOTKHAM: nêu các trường, chỉ rõ khóa chính và khóa ngoài.\nb) Viết câu lệnh (hoặc mô tả thao tác) để thêm một lượt khám của học sinh HS03 vào ngày 15/12/2026 với lí do “đau đầu”.",
        "answerParts": [],
        "review": "Một học sinh có thể đến khám nhiều lần. Mỗi lượt cần MaLK riêng, còn MaHS liên kết lượt khám với học sinh. Đối chiếu thứ tự các giá trị khi dùng INSERT INTO.",
        "notes": "Câu 3 (1,0 điểm):\na) (0,5 điểm) LUOTKHAM(MaLK, MaHS, NgayKham, LyDo) (0,25); khóa chính MaLK, khóa ngoài MaHS tham chiếu HOCSINH (0,25). Chấp nhận thiết kế khác hợp lí và đủ khóa.\nb) (0,5 điểm) Ví dụ SQL: INSERT INTO LUOTKHAM VALUES ('LK001', 'HS03', '2026-12-15', 'Đau đầu');  Dùng đúng loại lệnh thêm dữ liệu vào đúng bảng (0,25); giá trị khớp thứ tự và ý nghĩa các trường (0,25). Mô tả thao tác trên giao diện (mở bảng LUOTKHAM, thêm bản ghi mới, nhập đúng dữ liệu) chấm tương đương. Định dạng ngày theo cách lớp đã học.",
        "reviewPrompt": "Phòng y tế trường đã có bảng HOCSINH(MaHS, HoTen, MaLop) và cần ghi lại mỗi lượt học sinh đến khám (ngày khám, lí do).\na) Thiết kế bảng LUOTKHAM: nêu các trường, chỉ rõ khóa chính và khóa ngoài.\nb) Viết câu lệnh (hoặc mô tả thao tác) để thêm một lượt khám của học sinh HS03 vào ngày 15/12/2026 với lí do “đau đầu”."
      }
    ]
  },
  {
    "id": "tin-4",
    "subject": "Tin học",
    "semester": 1,
    "title": "Đề 4",
    "updatedAt": "2026-12-23",
    "questions": [
      {
        "id": "tin-4-mc-01",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Hệ điều hành iOS được dùng trên điện thoại của hãng nào?",
        "options": [
          "Samsung",
          "Apple",
          "Xiaomi",
          "Microsoft"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Hệ điều hành iOS được dùng trên điện thoại của hãng nào?"
      },
      {
        "id": "tin-4-mc-02",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Chức năng nào sau đây là chức năng của hệ điều hành?",
        "options": [
          "Quản lí tệp và thư mục",
          "Soạn thảo báo cáo",
          "Chỉnh sửa ảnh",
          "Thiết kế bảng tính lương"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "Chức năng nào sau đây là chức năng của hệ điều hành?"
      },
      {
        "id": "tin-4-mc-03",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Trong địa chỉ thư điện tử, phần đứng trước ký hiệu @ là gì?",
        "options": [
          "Tên miền của nhà cung cấp",
          "Tên người dùng (tên hộp thư)",
          "Giao thức truyền tin",
          "Mật khẩu"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Trong địa chỉ thư điện tử, phần đứng trước ký hiệu @ là gì?"
      },
      {
        "id": "tin-4-mc-04",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Địa chỉ thư điện tử nào sau đây KHÔNG hợp lệ?",
        "options": [
          "minh.hoang@outlook.com",
          "minh_hoang@gmail.com",
          "hoangminh2009@yahoo.com",
          "hoang.minh@"
        ],
        "answer": 3,
        "explain": "thiếu tên miền sau @.",
        "reviewPrompt": "Địa chỉ thư điện tử nào sau đây KHÔNG hợp lệ?"
      },
      {
        "id": "tin-4-mc-05",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Muốn gửi kèm một tệp ảnh theo thư, ta dùng chức năng nào?",
        "options": [
          "Trả lời (Reply)",
          "Chuyển tiếp (Forward)",
          "Đính kèm (Attach)",
          "Lưu nháp"
        ],
        "answer": 2,
        "explain": "",
        "reviewPrompt": "Muốn gửi kèm một tệp ảnh theo thư, ta dùng chức năng nào?"
      },
      {
        "id": "tin-4-mc-06",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Chức năng Chuyển tiếp (Forward) dùng để làm gì?",
        "options": [
          "Gửi thư đã nhận cho người khác",
          "Trả lời người gửi",
          "Xóa thư",
          "Đánh dấu thư là thư rác"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "Chức năng Chuyển tiếp (Forward) dùng để làm gì?"
      },
      {
        "id": "tin-4-mc-07",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Một phần mềm cho tải về và dùng không mất tiền nhưng không công bố mã nguồn. Phần mềm đó là:",
        "options": [
          "Phần mềm nguồn mở",
          "Phần mềm miễn phí nhưng không phải nguồn mở",
          "Phần mềm vi phạm bản quyền",
          "Hệ điều hành"
        ],
        "answer": 1,
        "explain": "miễn phí không đồng nghĩa nguồn mở.",
        "reviewPrompt": "Một phần mềm cho tải về và dùng không mất tiền nhưng không công bố mã nguồn. Phần mềm đó là:"
      },
      {
        "id": "tin-4-mc-08",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Cài đặt một bản Windows đã bị bẻ khóa (crack) lên máy tính là hành vi:",
        "options": [
          "Vi phạm bản quyền phần mềm",
          "Hợp pháp vì chỉ dùng cho cá nhân",
          "Được phép theo giấy phép công cộng",
          "Tương đương với dùng phần mềm nguồn mở"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "Cài đặt một bản Windows đã bị bẻ khóa (crack) lên máy tính là hành vi:"
      },
      {
        "id": "tin-4-mc-09",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Thông số “SSD 512 GB” trên máy tính xách tay cho biết điều gì?",
        "options": [
          "Dung lượng bộ nhớ RAM",
          "Dung lượng thiết bị lưu trữ",
          "Tốc độ của CPU",
          "Kích thước màn hình"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Thông số “SSD 512 GB” trên máy tính xách tay cho biết điều gì?"
      },
      {
        "id": "tin-4-mc-10",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Thông số độ phân giải màn hình “1920 × 1080” cho biết điều gì?",
        "options": [
          "Kích thước đường chéo màn hình",
          "Tần số quét của màn hình",
          "Số điểm ảnh theo chiều ngang × chiều dọc",
          "Dung lượng bộ nhớ đồ họa"
        ],
        "answer": 2,
        "explain": "",
        "reviewPrompt": "Thông số độ phân giải màn hình “1920 × 1080” cho biết điều gì?"
      },
      {
        "id": "tin-4-mc-11",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Nhóm nào sau đây gồm toàn các hệ quản trị cơ sở dữ liệu?",
        "options": [
          "Word, Excel, PowerPoint",
          "Chrome, Firefox, Edge",
          "Windows, Linux, Android",
          "MySQL, SQL Server, Oracle"
        ],
        "answer": 3,
        "explain": "",
        "reviewPrompt": "Nhóm nào sau đây gồm toàn các hệ quản trị cơ sở dữ liệu?"
      },
      {
        "id": "tin-4-mc-12",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Bảng DIEMTHI(SoBD, MaMon, Diem) lưu điểm thi; mỗi thí sinh (SoBD) thi nhiều môn. Khóa chính phù hợp của bảng là:",
        "options": [
          "SoBD",
          "MaMon",
          "Cặp (SoBD, MaMon)",
          "Diem"
        ],
        "answer": 2,
        "explain": "một thí sinh có nhiều dòng (nhiều môn) nên SoBD lặp lại; cặp (SoBD, MaMon) mới phân biệt được mỗi dòng.",
        "reviewPrompt": "Bảng DIEMTHI(SoBD, MaMon, Diem) lưu điểm thi; mỗi thí sinh (SoBD) thi nhiều môn. Khóa chính phù hợp của bảng là:"
      },
      {
        "id": "tin-4-mc-13",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Cho bảng HOCSINH(MaHS, HoTen, Lop, DiemTin). Câu lệnh nào lấy họ tên học sinh lớp 11A2 có điểm Tin từ 9 trở lên?",
        "options": [
          "SELECT HoTen FROM HOCSINH WHERE Lop = '11A2' AND DiemTin >= 9;",
          "SELECT HoTen FROM HOCSINH WHERE Lop = '11A2' OR DiemTin >= 9;",
          "SELECT Lop FROM HOCSINH WHERE HoTen >= 9;",
          "UPDATE HOCSINH SET DiemTin = 9 WHERE Lop = '11A2';"
        ],
        "answer": 0,
        "explain": "cần thỏa đồng thời hai điều kiện nên dùng AND.",
        "reviewPrompt": "Cho bảng HOCSINH(MaHS, HoTen, Lop, DiemTin). Câu lệnh nào lấy họ tên học sinh lớp 11A2 có điểm Tin từ 9 trở lên?"
      },
      {
        "id": "tin-4-mc-14",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Với bảng HOCSINH ở câu 13, câu lệnh nào lấy toàn bộ thông tin của các học sinh lớp 11A1?",
        "options": [
          "SELECT * FROM HOCSINH;",
          "SELECT HoTen FROM HOCSINH WHERE Lop = '11A1';",
          "DELETE FROM HOCSINH WHERE Lop = '11A1';",
          "SELECT * FROM HOCSINH WHERE Lop = '11A1';"
        ],
        "answer": 3,
        "explain": "“toàn bộ thông tin” dùng *, kèm điều kiện lớp.",
        "reviewPrompt": "Với bảng HOCSINH ở câu 13, câu lệnh nào lấy toàn bộ thông tin của các học sinh lớp 11A1?"
      },
      {
        "id": "tin-4-mc-15",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "CSDL thư viện có BANDOC(MaThe, HoTen), SACH(MaSach, TenSach) và MUON(MaPhieu, MaThe, MaSach, NgayMuon). Bảng MUON cần bao nhiêu khóa ngoài để liên kết với hai bảng còn lại?",
        "options": [
          "1",
          "2 (MaThe và MaSach)",
          "3",
          "Không cần khóa ngoài"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "CSDL thư viện có BANDOC(MaThe, HoTen), SACH(MaSach, TenSach) và MUON(MaPhieu, MaThe, MaSach, NgayMuon). Bảng MUON cần bao nhiêu khóa ngoài để liên kết với hai bảng còn lại?"
      },
      {
        "id": "tin-4-mc-16",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Câu lệnh nào cộng thêm 0,5 điểm Tin cho tất cả học sinh lớp 11A3?",
        "options": [
          "UPDATE HOCSINH SET DiemTin = 0.5 WHERE Lop = '11A3';",
          "UPDATE HOCSINH SET DiemTin = DiemTin + 0.5;",
          "UPDATE HOCSINH SET DiemTin = DiemTin + 0.5 WHERE Lop = '11A3';",
          "SELECT DiemTin + 0.5 FROM HOCSINH WHERE Lop = '11A3';"
        ],
        "answer": 2,
        "explain": "A gán điểm thành 0,5 thay vì cộng thêm; B cộng cho mọi lớp.",
        "reviewPrompt": "Câu lệnh nào cộng thêm 0,5 điểm Tin cho tất cả học sinh lớp 11A3?"
      },
      {
        "id": "tin-4-tf-01",
        "type": "tf",
        "section": "Phần II",
        "topic": "Phần II",
        "prompt": "Về ứng xử và an toàn trên mạng:",
        "statements": [
          {
            "text": "Giả danh người thân nhắn tin qua mạng xã hội nhờ chuyển tiền gấp là một thủ đoạn lừa đảo phổ biến.",
            "correct": true
          },
          {
            "text": "Gọi điện trực tiếp cho người thân để xác minh trước khi chuyển tiền là một biện pháp phòng tránh phù hợp.",
            "correct": true
          },
          {
            "text": "Đăng số CCCD, địa chỉ nhà của một bạn cùng lớp lên mạng để “bóc phốt” là chấp nhận được nếu bạn đó có lỗi.",
            "correct": false
          },
          {
            "text": "Khi gửi email cho thầy cô, có thể để trống tiêu đề và không cần ký tên vì thầy cô đã biết địa chỉ email của mình.",
            "correct": false
          }
        ],
        "explain": "phát tán thông tin cá nhân của người khác là sai, dù người đó có lỗi – email cần tiêu đề rõ ràng và ký tên, thể hiện sự lịch sự"
      },
      {
        "id": "tin-4-tf-02",
        "type": "tf",
        "section": "Phần II",
        "topic": "Phần II",
        "prompt": "Về các khái niệm cơ bản của hệ CSDL:",
        "statements": [
          {
            "text": "Mỗi hàng của một bảng (quan hệ) được gọi là một bộ (bản ghi).",
            "correct": true
          },
          {
            "text": "Giá trị của khóa chính có thể trùng nhau giữa các bản ghi.",
            "correct": false
          },
          {
            "text": "Một CSDL được lưu toàn bộ trên một máy chủ, người dùng ở nhiều nơi truy cập qua Internet, vẫn là CSDL tập trung.",
            "correct": true
          },
          {
            "text": "Với quan hệ MONHOC(MaMon, TenMon, SoTiet), TenMon và SoTiet là hai bộ của quan hệ.",
            "correct": false
          }
        ],
        "explain": "khóa chính không được trùng – dữ liệu vẫn lưu tại một nơi – TenMon và SoTiet là thuộc tính (trường); mỗi môn học mới là một bộ"
      },
      {
        "id": "tin-4-tf-03",
        "type": "tf",
        "section": "Phần II",
        "topic": "Phần II",
        "prompt": "CSDL quản lí nhân sự gồm hai bảng: NHANVIEN(MaNV, HoTen, MaPB) và PHONGBAN(MaPB, TenPB).",
        "statements": [
          {
            "text": "Để biết tên phòng ban, cần lấy trường TenPB trong bảng PHONGBAN.",
            "correct": true
          },
          {
            "text": "Trường HoTen thuộc bảng PHONGBAN.",
            "correct": false
          },
          {
            "text": "Muốn thêm một nhân viên mới, cần dùng câu lệnh cập nhật dữ liệu (ví dụ INSERT), không phải câu lệnh tạo bảng CREATE TABLE.",
            "correct": true
          },
          {
            "text": "Câu lệnh SELECT HoTen FROM NHANVIEN WHERE MaPB = 'KT'; cho danh sách họ tên các nhân viên thuộc phòng có mã KT.",
            "correct": true
          }
        ],
        "explain": "HoTen thuộc bảng NHANVIEN"
      },
      {
        "id": "tin-4-essay-01",
        "type": "essay",
        "section": "Phần III",
        "topic": "Phần III",
        "prompt": "a) Nêu khái niệm khóa và khóa ngoài trong CSDL quan hệ.\nb) Trong bài toán quản lí thư viện, kể hai loại thông tin cần lưu trữ và hai yêu cầu khai thác thông tin.",
        "answerParts": [],
        "review": "Khóa giúp phân biệt từng bộ. Khóa ngoài liên kết các bảng. Với thư viện, hãy phân biệt dữ liệu cần lưu như tên sách với thao tác khai thác như tìm sách theo tên.",
        "notes": "Câu 1 (1,0 điểm):\na) (0,5 điểm) Khóa: thuộc tính (hoặc tập thuộc tính) có giá trị phân biệt được các bộ trong bảng (0,25). Khóa ngoài: thuộc tính trong bảng này dùng để tham chiếu tới khóa chính của bảng khác, tạo liên kết giữa hai bảng (0,25).\nb) (0,5 điểm) Thông tin cần lưu (0,25 – đủ hai ý): ví dụ thông tin sách, thông tin bạn đọc, thông tin mượn trả. Yêu cầu khai thác (0,25 – đủ hai ý): ví dụ tìm sách theo tên, liệt kê sách quá hạn chưa trả, thống kê sách được mượn nhiều.",
        "reviewPrompt": "a) Nêu khái niệm khóa và khóa ngoài trong CSDL quan hệ.\nb) Trong bài toán quản lí thư viện, kể hai loại thông tin cần lưu trữ và hai yêu cầu khai thác thông tin."
      },
      {
        "id": "tin-4-essay-02",
        "type": "essay",
        "section": "Phần III",
        "topic": "Phần III",
        "prompt": "Phân biệt kiến trúc CSDL tập trung và CSDL phân tán. Với mỗi loại, nêu một ví dụ hoặc một ưu điểm.",
        "answerParts": [],
        "review": "So sánh vị trí lưu dữ liệu trong hai kiến trúc. Thử giải thích vì sao thư viện một trường có thể quản lí tập trung, còn ngân hàng nhiều chi nhánh có thể lưu dữ liệu phân tán.",
        "notes": "Câu 2 (1,0 điểm):\n• (0,25) Tập trung: toàn bộ dữ liệu được lưu tại một nơi (một máy chủ hoặc một địa điểm).\n• (0,25) Phân tán: dữ liệu được lưu ở nhiều địa điểm nối mạng, nhưng người dùng khai thác như một CSDL thống nhất.\n• (0,5) Mỗi ví dụ hoặc ưu điểm hợp lí 0,25. Ví dụ: tập trung – CSDL thư viện của một trường, dễ quản lí và bảo mật; phân tán – CSDL của ngân hàng có nhiều chi nhánh, dữ liệu ở gần nơi sử dụng, một nơi gặp sự cố không làm ngừng toàn hệ thống.",
        "reviewPrompt": "Phân biệt kiến trúc CSDL tập trung và CSDL phân tán. Với mỗi loại, nêu một ví dụ hoặc một ưu điểm."
      },
      {
        "id": "tin-4-essay-03",
        "type": "essay",
        "section": "Phần III",
        "topic": "Phần III",
        "prompt": "Trường có nhiều câu lạc bộ (CLB); mỗi học sinh tham gia một CLB.\na) Thiết kế hai bảng CLB và THANHVIEN: nêu các trường, chỉ rõ khóa chính của mỗi bảng và khóa ngoài dùng để liên kết.\nb) Viết câu lệnh tạo bảng CLB với khóa chính (hoặc mô tả các bước tạo bảng và chỉ định khóa chính trên phần mềm đã học).",
        "answerParts": [],
        "review": "MaCLB xác định câu lạc bộ và MaHS xác định thành viên. Hãy chỉ ra trường liên kết hai bảng và vị trí khai báo PRIMARY KEY khi tạo bảng CLB.",
        "notes": "Câu 3 (1,0 điểm):\na) (0,5 điểm) CLB(MaCLB, TenCLB, ...), khóa chính MaCLB (0,25). THANHVIEN(MaHS, HoTen, MaLop, MaCLB), khóa chính MaHS, khóa ngoài MaCLB tham chiếu CLB (0,25).\nb) (0,5 điểm) Ví dụ SQL: CREATE TABLE CLB (MaCLB VARCHAR(10) PRIMARY KEY, TenCLB VARCHAR(100));  Dùng đúng lệnh tạo bảng với các trường hợp lí (0,25); chỉ định đúng khóa chính (0,25). Mô tả thao tác trên giao diện (tạo bảng, khai báo các trường, đặt MaCLB làm khóa chính) chấm tương đương.",
        "reviewPrompt": "Trường có nhiều câu lạc bộ (CLB); mỗi học sinh tham gia một CLB.\na) Thiết kế hai bảng CLB và THANHVIEN: nêu các trường, chỉ rõ khóa chính của mỗi bảng và khóa ngoài dùng để liên kết.\nb) Viết câu lệnh tạo bảng CLB với khóa chính (hoặc mô tả các bước tạo bảng và chỉ định khóa chính trên phần mềm đã học)."
      }
    ]
  },
  {
    "id": "tin-5",
    "subject": "Tin học",
    "semester": 1,
    "title": "Đề 5",
    "updatedAt": "2026-12-23",
    "questions": [
      {
        "id": "tin-5-mc-01",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Trong lịch sử phát triển của hệ điều hành máy tính cá nhân (PC), sự chuyển đổi từ giao diện dòng lệnh (như MS-DOS) sang giao diện đồ họa (như Windows) mang lại thay đổi nổi bật nào cho người dùng?",
        "options": [
          "Người dùng chỉ có thể điều khiển máy tính bằng cách gõ các câu lệnh văn bản",
          "Thao tác trực quan thông qua cửa sổ, biểu tượng, bảng chọn và chuột",
          "Máy tính không còn cần đến hệ điều hành để quản lí phần cứng",
          "Mọi phần mềm thương mại đều tự động trở thành phần mềm nguồn mở"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Trong lịch sử phát triển của hệ điều hành máy tính cá nhân (PC), sự chuyển đổi từ giao diện dòng lệnh (như MS-DOS) sang giao diện đồ họa (như Windows) mang lại thay đổi nổi bật nào cho người dùng?"
      },
      {
        "id": "tin-5-mc-02",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "So với hệ điều hành dành cho máy tính để bàn, hệ điều hành cho thiết bị di động (như Android, iOS) có đặc điểm nổi bật nào sau đây?",
        "options": [
          "Tối ưu cho màn hình cảm ứng, tích hợp sẵn quản lí kết nối di động và cảm biến",
          "Không hỗ trợ kết nối mạng không dây và không cài thêm được ứng dụng",
          "Bắt buộc phải sử dụng chuột và bàn phím vật lí mới điều khiển được",
          "Chỉ dùng để gọi điện, không quản lí tệp hay bộ nhớ"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "So với hệ điều hành dành cho máy tính để bàn, hệ điều hành cho thiết bị di động (như Android, iOS) có đặc điểm nổi bật nào sau đây?"
      },
      {
        "id": "tin-5-mc-03",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Trường THPT A cấp cho mỗi giáo viên một hộp thư có dạng ten.gv@thpta.edu.vn để trao đổi công việc, còn học sinh thường tự đăng ký hộp thư dạng ten.hs@gmail.com. Hai ví dụ trên minh họa cho cách phân loại email nào?",
        "options": [
          "Email theo tên miền riêng của tổ chức và email cá nhân miễn phí của nhà cung cấp công cộng",
          "Email không cần kết nối mạng và email chỉ nhận được văn bản thuần túy",
          "Email không có tên người dùng và email không có tên miền",
          "Thư giấy truyền thống và tin nhắn SMS qua sim điện thoại"
        ],
        "answer": 0,
        "explain": "",
        "reviewPrompt": "Trường THPT A cấp cho mỗi giáo viên một hộp thư có dạng ten.gv@thpta.edu.vn để trao đổi công việc, còn học sinh thường tự đăng ký hộp thư dạng ten.hs@gmail.com. Hai ví dụ trên minh họa cho cách phân loại email nào?"
      },
      {
        "id": "tin-5-mc-04",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Lớp trưởng thu thập danh sách 4 địa chỉ email của các bạn trong tổ như sau: (1) hai.nam@gmail.com; (2) thu_ha@outlook.com; (3) minh anh@yahoo.com; (4) quoc.bao@@gmail.com. Trong danh sách này có bao nhiêu địa chỉ viết đúng quy tắc?",
        "options": [
          "1",
          "2",
          "3",
          "4"
        ],
        "answer": 1,
        "explain": "Chỉ (1) và (2) đúng; (3) chứa khoảng trắng, (4) có hai ký tự @.",
        "reviewPrompt": "Lớp trưởng thu thập danh sách 4 địa chỉ email của các bạn trong tổ như sau: (1) hai.nam@gmail.com; (2) thu_ha@outlook.com; (3) minh anh@yahoo.com; (4) quoc.bao@@gmail.com. Trong danh sách này có bao nhiêu địa chỉ viết đúng quy tắc?"
      },
      {
        "id": "tin-5-mc-05",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Trình tự các bước cơ bản để tạo và gửi một thư điện tử mới trên dịch vụ webmail là:",
        "options": [
          "Nhấn Gửi -> Đăng nhập hộp thư -> Nhập địa chỉ người nhận -> Chọn Soạn thư",
          "Chọn Soạn thư -> Nhấn Gửi -> Đăng nhập hộp thư -> Nhập nội dung",
          "Đăng nhập hộp thư -> Chọn Soạn thư -> Nhập địa chỉ người nhận, tiêu đề, nội dung -> Nhấn Gửi",
          "Nhập tiêu đề -> Tắt trình duyệt -> Đăng nhập hộp thư -> Nhấn Gửi"
        ],
        "answer": 2,
        "explain": "",
        "reviewPrompt": "Trình tự các bước cơ bản để tạo và gửi một thư điện tử mới trên dịch vụ webmail là:"
      },
      {
        "id": "tin-5-mc-06",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Giáo viên chủ nhiệm muốn gửi cùng một thư thông báo cho 10 phụ huynh nhưng không muốn các phụ huynh nhìn thấy địa chỉ email của nhau. Giáo viên nên nhập danh sách địa chỉ vào ô nào?",
        "options": [
          "Subject (Tiêu đề)",
          "Bcc",
          "Cc",
          "Nội dung chữ ký cuối thư"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Giáo viên chủ nhiệm muốn gửi cùng một thư thông báo cho 10 phụ huynh nhưng không muốn các phụ huynh nhìn thấy địa chỉ email của nhau. Giáo viên nên nhập danh sách địa chỉ vào ô nào?"
      },
      {
        "id": "tin-5-mc-07",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Một câu lạc bộ sinh viên muốn cài đặt bộ phần mềm văn phòng (soạn văn bản, bảng tính, trình chiếu) lên 20 máy tính mà không tốn chi phí mua giấy phép và vẫn tuân thủ pháp luật về bản quyền. Lựa chọn nào phù hợp nhất?",
        "options": [
          "Cài bản Microsoft Office thương mại đã bị bẻ khóa (crack)",
          "Cài bộ phần mềm nguồn mở như LibreOffice/OpenOffice (Writer, Calc, Impress) theo giấy phép công cộng",
          "Sao chép trái phép khóa bản quyền trả phí của một công ty khác",
          "Không cài hệ điều hành để khỏi cần tuân thủ bản quyền"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Một câu lạc bộ sinh viên muốn cài đặt bộ phần mềm văn phòng (soạn văn bản, bảng tính, trình chiếu) lên 20 máy tính mà không tốn chi phí mua giấy phép và vẫn tuân thủ pháp luật về bản quyền. Lựa chọn nào phù hợp nhất?"
      },
      {
        "id": "tin-5-mc-08",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Nhóm học sinh cùng làm báo cáo trên Google Docs (chạy trên trình duyệt Internet). Trưởng nhóm muốn hai thành viên khác cùng gõ và sửa nội dung trực tiếp vào tài liệu đó từ nhà. Trưởng nhóm cần kích hoạt chức năng nào?",
        "options": [
          "Tải tệp xuống máy dưới dạng ảnh tĩnh rồi tắt kết nối mạng",
          "Chọn Chia sẻ (Share) và cấp quyền Người chỉnh sửa (Editor) cho tài khoản của hai thành viên",
          "Đổi độ phân giải màn hình máy tính của trưởng nhóm",
          "Xóa tệp khỏi đám mây trước khi các bạn mở liên kết"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Nhóm học sinh cùng làm báo cáo trên Google Docs (chạy trên trình duyệt Internet). Trưởng nhóm muốn hai thành viên khác cùng gõ và sửa nội dung trực tiếp vào tài liệu đó từ nhà. Trưởng nhóm cần kích hoạt chức năng nào?"
      },
      {
        "id": "tin-5-mc-09",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Tài liệu hướng dẫn của một mẫu chuột không dây ghi: “Hỗ trợ hai chế độ: (1) Bluetooth 5.0; (2) Đầu thu USB 2.4 GHz gắn ở khe dưới đáy chuột. Lưu ý: Máy tính để bàn không có mô-đun Bluetooth cần dùng chế độ (2)”. Khi kết nối chuột này với một máy tính để bàn không có Bluetooth, thao tác đúng theo hướng dẫn là:",
        "options": [
          "Cắm cáp HDMI từ màn hình sang chuột",
          "Chỉ bật chế độ Bluetooth trên chuột và không cắm gì vào máy tính",
          "Lấy đầu thu USB dưới đáy chuột cắm vào cổng USB của thân máy và gạt công tắc sang chế độ 2.4 GHz",
          "Cắm đầu thu USB vào ổ cắm điện 220V trên tường"
        ],
        "answer": 2,
        "explain": "",
        "reviewPrompt": "Tài liệu hướng dẫn của một mẫu chuột không dây ghi: “Hỗ trợ hai chế độ: (1) Bluetooth 5.0; (2) Đầu thu USB 2.4 GHz gắn ở khe dưới đáy chuột. Lưu ý: Máy tính để bàn không có mô-đun Bluetooth cần dùng chế độ (2)”. Khi kết nối chuột này với một máy tính để bàn không có Bluetooth, thao tác đúng theo hướng dẫn là:"
      },
      {
        "id": "tin-5-mc-10",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Dựa vào bảng thông số trên, nhận định nào sau đây là đúng?",
        "options": [
          "Máy X có màn hình nhỏ gọn hơn và không gian lưu trữ dữ liệu lâu dài lớn hơn Máy Y",
          "Máy Y lưu trữ được nhiều tệp video hơn Máy X nhờ thông số 16 GB",
          "Máy X có bộ nhớ RAM gấp đôi Máy Y",
          "Hai máy có kích thước màn hình bằng nhau vì cùng thông số 2,8 GHz"
        ],
        "answer": 0,
        "explain": "Máy X màn hình 14 inch (< 15,6 inch) và SSD 512 GB (> 256 GB); 16 GB của Máy Y là RAM chứ không phải ổ cứng lưu trữ.",
        "reviewPrompt": "Cho bảng thông số kĩ thuật của hai mẫu máy tính xách tay cùng tầm giá:\nMẫu máy | Kích thước màn hình | CPU | RAM | Ổ cứng SSD\nMáy X | 14 inch | 2,8 GHz | 8 GB | 512 GB\nMáy Y | 15,6 inch | 2,8 GHz | 16 GB | 256 GB\nDựa vào bảng thông số trên, nhận định nào sau đây là đúng?",
        "contextBlocks": [
          {
            "type": "text",
            "text": "Cho bảng thông số kĩ thuật của hai mẫu máy tính xách tay cùng tầm giá:"
          },
          {
            "type": "table",
            "rows": [
              [
                "Mẫu máy",
                "Kích thước màn hình",
                "CPU",
                "RAM",
                "Ổ cứng SSD"
              ],
              [
                "Máy X",
                "14 inch",
                "2,8 GHz",
                "8 GB",
                "512 GB"
              ],
              [
                "Máy Y",
                "15,6 inch",
                "2,8 GHz",
                "16 GB",
                "256 GB"
              ]
            ]
          }
        ]
      },
      {
        "id": "tin-5-mc-11",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Tại phòng đào tạo của một trường học có ba công việc trên CSDL: (1) Định nghĩa cấu trúc bảng mới CHUYENDE; (2) Sửa lại số điện thoại cho một học sinh vừa đổi số; (3) Lọc danh sách học sinh đăng ký chuyên đề Tin học. Ba công việc (1), (2), (3) lần lượt thuộc nhóm thao tác nào?",
        "options": [
          "Cập nhật – Tạo lập – Truy xuất",
          "Tạo lập – Cập nhật – Truy xuất",
          "Truy xuất – Cập nhật – Tạo lập",
          "Tạo lập – Truy xuất – Cập nhật\nDùng dữ liệu CSDL quản lí căng-tin trường học dưới đây để trả lời các câu từ Câu 12 đến Câu 16. Biết bảng MONAN có khóa chính là MaMon; bảng HOADON có khóa chính là MaHD và khóa ngoài là MaMon tham chiếu tới bảng MONAN.\nBảng MONAN\n\nBảng HOADON"
        ],
        "answer": 1,
        "explain": "",
        "reviewPrompt": "Tại phòng đào tạo của một trường học có ba công việc trên CSDL: (1) Định nghĩa cấu trúc bảng mới CHUYENDE; (2) Sửa lại số điện thoại cho một học sinh vừa đổi số; (3) Lọc danh sách học sinh đăng ký chuyên đề Tin học. Ba công việc (1), (2), (3) lần lượt thuộc nhóm thao tác nào?"
      },
      {
        "id": "tin-5-mc-12",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Khi nhập thêm một dòng mới vào bảng MONAN, bản ghi nào sau đây sẽ bị hệ quản trị CSDL từ chối vì vi phạm ràng buộc khóa chính?",
        "options": [
          "('M05', 'Bánh mì trứng', 20000)",
          "('M02', 'Trà đào', 16000)",
          "('M06', 'Xôi mặn', 15000)",
          "('M07', 'Sữa tươi', 12000)"
        ],
        "answer": 1,
        "explain": "MaMon = 'M02' đã tồn tại ở dòng thứ hai của MONAN. Các phương án A, C, D có MaMon mới nên hợp lệ (trùng DonGia không vi phạm khóa chính).",
        "reviewPrompt": "Dùng dữ liệu CSDL quản lí căng-tin trường học dưới đây để trả lời các câu từ Câu 12 đến Câu 16. Biết bảng MONAN có khóa chính là MaMon; bảng HOADON có khóa chính là MaHD và khóa ngoài là MaMon tham chiếu tới bảng MONAN.\nBảng MONAN\nMaMon | TenMon | DonGia\nM01 | Bánh mì | 15000\nM02 | Sữa đậu nành | 12000\nM03 | Cơm phần | 25000\nM04 | Nước cam | 18000\nBảng HOADON\nMaHD | MaMon | SoLuong | NgayBan\nHD01 | M01 | 2 | 18/12/2026\nHD02 | M03 | 1 | 18/12/2026\nHD03 | M01 | 3 | 19/12/2026\nKhi nhập thêm một dòng mới vào bảng MONAN, bản ghi nào sau đây sẽ bị hệ quản trị CSDL từ chối vì vi phạm ràng buộc khóa chính?",
        "contextBlocks": [
          {
            "type": "text",
            "text": "Dùng dữ liệu CSDL quản lí căng-tin trường học dưới đây để trả lời các câu từ Câu 12 đến Câu 16. Biết bảng MONAN có khóa chính là MaMon; bảng HOADON có khóa chính là MaHD và khóa ngoài là MaMon tham chiếu tới bảng MONAN."
          },
          {
            "type": "text",
            "text": "Bảng MONAN"
          },
          {
            "type": "table",
            "rows": [
              [
                "MaMon",
                "TenMon",
                "DonGia"
              ],
              [
                "M01",
                "Bánh mì",
                "15000"
              ],
              [
                "M02",
                "Sữa đậu nành",
                "12000"
              ],
              [
                "M03",
                "Cơm phần",
                "25000"
              ],
              [
                "M04",
                "Nước cam",
                "18000"
              ]
            ]
          },
          {
            "type": "text",
            "text": "Bảng HOADON"
          },
          {
            "type": "table",
            "rows": [
              [
                "MaHD",
                "MaMon",
                "SoLuong",
                "NgayBan"
              ],
              [
                "HD01",
                "M01",
                "2",
                "18/12/2026"
              ],
              [
                "HD02",
                "M03",
                "1",
                "18/12/2026"
              ],
              [
                "HD03",
                "M01",
                "3",
                "19/12/2026"
              ]
            ]
          }
        ]
      },
      {
        "id": "tin-5-mc-13",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Giả sử hệ quản trị CSDL đang kiểm tra chặt ràng buộc khóa ngoài (không tự động xóa dây chuyền). Thao tác xóa nào trên bảng MONAN sẽ bị từ chối?",
        "options": [
          "Xóa món có MaMon = 'M02'",
          "Xóa món có MaMon = 'M04'",
          "Xóa món có MaMon = 'M01'",
          "Thêm món mới M08 trước khi lập hóa đơn"
        ],
        "answer": 2,
        "explain": "M01 đang xuất hiện ở HD01 và HD03 trong bảng HOADON; xóa M01 sẽ làm các hóa đơn đó mất bản ghi tham chiếu. M02 và M04 chưa có hóa đơn nào nên xóa được.",
        "reviewPrompt": "Dùng dữ liệu CSDL quản lí căng-tin trường học dưới đây để trả lời các câu từ Câu 12 đến Câu 16. Biết bảng MONAN có khóa chính là MaMon; bảng HOADON có khóa chính là MaHD và khóa ngoài là MaMon tham chiếu tới bảng MONAN.\nBảng MONAN\nMaMon | TenMon | DonGia\nM01 | Bánh mì | 15000\nM02 | Sữa đậu nành | 12000\nM03 | Cơm phần | 25000\nM04 | Nước cam | 18000\nBảng HOADON\nMaHD | MaMon | SoLuong | NgayBan\nHD01 | M01 | 2 | 18/12/2026\nHD02 | M03 | 1 | 18/12/2026\nHD03 | M01 | 3 | 19/12/2026\nGiả sử hệ quản trị CSDL đang kiểm tra chặt ràng buộc khóa ngoài (không tự động xóa dây chuyền). Thao tác xóa nào trên bảng MONAN sẽ bị từ chối?",
        "contextBlocks": [
          {
            "type": "text",
            "text": "Dùng dữ liệu CSDL quản lí căng-tin trường học dưới đây để trả lời các câu từ Câu 12 đến Câu 16. Biết bảng MONAN có khóa chính là MaMon; bảng HOADON có khóa chính là MaHD và khóa ngoài là MaMon tham chiếu tới bảng MONAN."
          },
          {
            "type": "text",
            "text": "Bảng MONAN"
          },
          {
            "type": "table",
            "rows": [
              [
                "MaMon",
                "TenMon",
                "DonGia"
              ],
              [
                "M01",
                "Bánh mì",
                "15000"
              ],
              [
                "M02",
                "Sữa đậu nành",
                "12000"
              ],
              [
                "M03",
                "Cơm phần",
                "25000"
              ],
              [
                "M04",
                "Nước cam",
                "18000"
              ]
            ]
          },
          {
            "type": "text",
            "text": "Bảng HOADON"
          },
          {
            "type": "table",
            "rows": [
              [
                "MaHD",
                "MaMon",
                "SoLuong",
                "NgayBan"
              ],
              [
                "HD01",
                "M01",
                "2",
                "18/12/2026"
              ],
              [
                "HD02",
                "M03",
                "1",
                "18/12/2026"
              ],
              [
                "HD03",
                "M01",
                "3",
                "19/12/2026"
              ]
            ]
          }
        ]
      },
      {
        "id": "tin-5-mc-14",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Thực hiện truy vấn lấy trường TenMon từ bảng MONAN với điều kiện DonGia < 18000. Kết quả thu được gồm:",
        "options": [
          "Bánh mì, Sữa đậu nành",
          "Bánh mì, Sữa đậu nành, Nước cam",
          "Cơm phần, Nước cam",
          "Chỉ có Sữa đậu nành"
        ],
        "answer": 0,
        "explain": "Điều kiện DonGia < 18000 (nhỏ hơn hẳn 18000) chỉ nhận M01 (15000) và M02 (12000), không lấy M04 (18000).",
        "reviewPrompt": "Dùng dữ liệu CSDL quản lí căng-tin trường học dưới đây để trả lời các câu từ Câu 12 đến Câu 16. Biết bảng MONAN có khóa chính là MaMon; bảng HOADON có khóa chính là MaHD và khóa ngoài là MaMon tham chiếu tới bảng MONAN.\nBảng MONAN\nMaMon | TenMon | DonGia\nM01 | Bánh mì | 15000\nM02 | Sữa đậu nành | 12000\nM03 | Cơm phần | 25000\nM04 | Nước cam | 18000\nBảng HOADON\nMaHD | MaMon | SoLuong | NgayBan\nHD01 | M01 | 2 | 18/12/2026\nHD02 | M03 | 1 | 18/12/2026\nHD03 | M01 | 3 | 19/12/2026\nThực hiện truy vấn lấy trường TenMon từ bảng MONAN với điều kiện DonGia < 18000. Kết quả thu được gồm:",
        "contextBlocks": [
          {
            "type": "text",
            "text": "Dùng dữ liệu CSDL quản lí căng-tin trường học dưới đây để trả lời các câu từ Câu 12 đến Câu 16. Biết bảng MONAN có khóa chính là MaMon; bảng HOADON có khóa chính là MaHD và khóa ngoài là MaMon tham chiếu tới bảng MONAN."
          },
          {
            "type": "text",
            "text": "Bảng MONAN"
          },
          {
            "type": "table",
            "rows": [
              [
                "MaMon",
                "TenMon",
                "DonGia"
              ],
              [
                "M01",
                "Bánh mì",
                "15000"
              ],
              [
                "M02",
                "Sữa đậu nành",
                "12000"
              ],
              [
                "M03",
                "Cơm phần",
                "25000"
              ],
              [
                "M04",
                "Nước cam",
                "18000"
              ]
            ]
          },
          {
            "type": "text",
            "text": "Bảng HOADON"
          },
          {
            "type": "table",
            "rows": [
              [
                "MaHD",
                "MaMon",
                "SoLuong",
                "NgayBan"
              ],
              [
                "HD01",
                "M01",
                "2",
                "18/12/2026"
              ],
              [
                "HD02",
                "M03",
                "1",
                "18/12/2026"
              ],
              [
                "HD03",
                "M01",
                "3",
                "19/12/2026"
              ]
            ]
          }
        ]
      },
      {
        "id": "tin-5-mc-15",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Để kết xuất bảng tổng hợp gồm các cột (MaHD, TenMon, SoLuong, NgayBan) phục vụ đối chiếu cuối ngày, truy vấn cần lấy dữ liệu như thế nào?",
        "options": [
          "Chỉ lấy từ bảng HOADON là đủ cả bốn cột",
          "Chỉ lấy từ bảng MONAN là đủ cả bốn cột",
          "Kết hợp cả hai bảng HOADON và MONAN thông qua trường liên kết MaMon",
          "Kết hợp hai bảng thông qua trường DonGia"
        ],
        "answer": 2,
        "explain": "",
        "reviewPrompt": "Dùng dữ liệu CSDL quản lí căng-tin trường học dưới đây để trả lời các câu từ Câu 12 đến Câu 16. Biết bảng MONAN có khóa chính là MaMon; bảng HOADON có khóa chính là MaHD và khóa ngoài là MaMon tham chiếu tới bảng MONAN.\nBảng MONAN\nMaMon | TenMon | DonGia\nM01 | Bánh mì | 15000\nM02 | Sữa đậu nành | 12000\nM03 | Cơm phần | 25000\nM04 | Nước cam | 18000\nBảng HOADON\nMaHD | MaMon | SoLuong | NgayBan\nHD01 | M01 | 2 | 18/12/2026\nHD02 | M03 | 1 | 18/12/2026\nHD03 | M01 | 3 | 19/12/2026\nĐể kết xuất bảng tổng hợp gồm các cột (MaHD, TenMon, SoLuong, NgayBan) phục vụ đối chiếu cuối ngày, truy vấn cần lấy dữ liệu như thế nào?",
        "contextBlocks": [
          {
            "type": "text",
            "text": "Dùng dữ liệu CSDL quản lí căng-tin trường học dưới đây để trả lời các câu từ Câu 12 đến Câu 16. Biết bảng MONAN có khóa chính là MaMon; bảng HOADON có khóa chính là MaHD và khóa ngoài là MaMon tham chiếu tới bảng MONAN."
          },
          {
            "type": "text",
            "text": "Bảng MONAN"
          },
          {
            "type": "table",
            "rows": [
              [
                "MaMon",
                "TenMon",
                "DonGia"
              ],
              [
                "M01",
                "Bánh mì",
                "15000"
              ],
              [
                "M02",
                "Sữa đậu nành",
                "12000"
              ],
              [
                "M03",
                "Cơm phần",
                "25000"
              ],
              [
                "M04",
                "Nước cam",
                "18000"
              ]
            ]
          },
          {
            "type": "text",
            "text": "Bảng HOADON"
          },
          {
            "type": "table",
            "rows": [
              [
                "MaHD",
                "MaMon",
                "SoLuong",
                "NgayBan"
              ],
              [
                "HD01",
                "M01",
                "2",
                "18/12/2026"
              ],
              [
                "HD02",
                "M03",
                "1",
                "18/12/2026"
              ],
              [
                "HD03",
                "M01",
                "3",
                "19/12/2026"
              ]
            ]
          }
        ]
      },
      {
        "id": "tin-5-mc-16",
        "type": "mcq",
        "section": "Phần I",
        "topic": "Phần I",
        "prompt": "Người quản lí thực hiện thao tác cập nhật trên bảng MONAN: tăng DonGia thêm 2000 cho các món thỏa điều kiện DonGia <= 15000. Sau khi thực hiện xong, DonGia của M01 và M04 lần lượt là:",
        "options": [
          "15000 và 18000",
          "17000 và 20000",
          "15000 và 20000",
          "17000 và 18000"
        ],
        "answer": 3,
        "explain": "Chỉ M01 (15000) và M02 (12000) thỏa <= 15000 nên M01 tăng lên 17000; M04 (18000) không thỏa điều kiện nên giữ nguyên 18000.",
        "reviewPrompt": "Dùng dữ liệu CSDL quản lí căng-tin trường học dưới đây để trả lời các câu từ Câu 12 đến Câu 16. Biết bảng MONAN có khóa chính là MaMon; bảng HOADON có khóa chính là MaHD và khóa ngoài là MaMon tham chiếu tới bảng MONAN.\nBảng MONAN\nMaMon | TenMon | DonGia\nM01 | Bánh mì | 15000\nM02 | Sữa đậu nành | 12000\nM03 | Cơm phần | 25000\nM04 | Nước cam | 18000\nBảng HOADON\nMaHD | MaMon | SoLuong | NgayBan\nHD01 | M01 | 2 | 18/12/2026\nHD02 | M03 | 1 | 18/12/2026\nHD03 | M01 | 3 | 19/12/2026\nNgười quản lí thực hiện thao tác cập nhật trên bảng MONAN: tăng DonGia thêm 2000 cho các món thỏa điều kiện DonGia <= 15000. Sau khi thực hiện xong, DonGia của M01 và M04 lần lượt là:",
        "contextBlocks": [
          {
            "type": "text",
            "text": "Dùng dữ liệu CSDL quản lí căng-tin trường học dưới đây để trả lời các câu từ Câu 12 đến Câu 16. Biết bảng MONAN có khóa chính là MaMon; bảng HOADON có khóa chính là MaHD và khóa ngoài là MaMon tham chiếu tới bảng MONAN."
          },
          {
            "type": "text",
            "text": "Bảng MONAN"
          },
          {
            "type": "table",
            "rows": [
              [
                "MaMon",
                "TenMon",
                "DonGia"
              ],
              [
                "M01",
                "Bánh mì",
                "15000"
              ],
              [
                "M02",
                "Sữa đậu nành",
                "12000"
              ],
              [
                "M03",
                "Cơm phần",
                "25000"
              ],
              [
                "M04",
                "Nước cam",
                "18000"
              ]
            ]
          },
          {
            "type": "text",
            "text": "Bảng HOADON"
          },
          {
            "type": "table",
            "rows": [
              [
                "MaHD",
                "MaMon",
                "SoLuong",
                "NgayBan"
              ],
              [
                "HD01",
                "M01",
                "2",
                "18/12/2026"
              ],
              [
                "HD02",
                "M03",
                "1",
                "18/12/2026"
              ],
              [
                "HD03",
                "M01",
                "3",
                "19/12/2026"
              ]
            ]
          }
        ]
      },
      {
        "id": "tin-5-tf-01",
        "type": "tf",
        "section": "Phần II",
        "topic": "Phần II",
        "prompt": "Nam nhận được email từ địa chỉ lạ hotro-khachhang@freemail-vn.xyz thông báo tài khoản ngân hàng sắp bị khóa, đính kèm tệp CapNhatBaoMat.exe và thúc giục nhập mật khẩu, mã OTP trong vòng 15 phút. Cùng lúc đó, trong nhóm chat của lớp, một bạn chụp màn hình tin nhắn riêng tư của bạn khác đăng lên để cả nhóm trêu đùa.",
        "statements": [
          {
            "text": "Email mạo danh ngân hàng kèm tệp lạ và thúc giục cung cấp mật khẩu, mã OTP là một thủ đoạn lừa đảo trực tuyến phổ biến.",
            "correct": true
          },
          {
            "text": "Mở chạy thử tệp CapNhatBaoMat.exe trên máy tính cá nhân để xem giao diện bên trong là cách kiểm tra an toàn.",
            "correct": false
          },
          {
            "text": "Chụp màn hình tin nhắn riêng tư của người khác đăng lên nhóm chung để trêu đùa là hành vi thiếu văn hóa và xâm phạm quyền riêng tư.",
            "correct": true
          },
          {
            "text": "Cách xử lí phù hợp cho Nam là không mở tệp hay nhập thông tin, kiểm tra qua kênh chính thức của ngân hàng nếu cần, đồng thời nhắn góp ý lịch sự để bạn gỡ ảnh tin nhắn riêng trong nhóm lớp.",
            "correct": true
          }
        ],
        "explain": "chạy tệp .exe lạ có nguy cơ nhiễm mã độc chiếm quyền điều khiển máy"
      },
      {
        "id": "tin-5-tf-02",
        "type": "tf",
        "section": "Phần II",
        "topic": "Phần II",
        "prompt": "Trước đây trạm y tế quản lí danh sách tiêm chủng bằng nhiều cuốn sổ giấy rời rạc nên dễ trùng lặp và rất mất thời gian thống kê. Hiện nay ngành y tế triển khai hệ CSDL tiêm chủng: mỗi địa phương có máy chủ đặt tại trung tâm y tế để lưu dữ liệu khu vực mình, các máy chủ kết nối mạng với nhau tạo thành một hệ CSDL thống nhất trên toàn thành phố.",
        "statements": [
          {
            "text": "Việc chuyển sang dùng CSDL đáp ứng nhu cầu lưu trữ dữ liệu có tổ chức, giảm dư thừa và khai thác thông tin nhanh cho bài toán quản lí.",
            "correct": true
          },
          {
            "text": "Sao lưu dữ liệu định kỳ không được xem là biện pháp bảo vệ an toàn cho hệ CSDL.",
            "correct": false
          },
          {
            "text": "Cách tổ chức dữ liệu đặt tại nhiều máy chủ ở các địa phương nối mạng nhưng khai thác thống nhất như trên thuộc kiến trúc hệ CSDL phân tán.",
            "correct": true
          },
          {
            "text": "Khi thiết kế bảng lưu thông tin trẻ tiêm chủng, nên tách thành các trường như (MaTre, HoTen, NgaySinh, DiaChi) thay vì gộp chung cả họ tên, ngày sinh và địa chỉ vào một cột văn bản duy nhất.",
            "correct": true
          }
        ],
        "explain": "sao lưu định kỳ là biện pháp quan trọng để bảo vệ, khôi phục CSDL"
      },
      {
        "id": "tin-5-tf-03",
        "type": "tf",
        "section": "Phần II",
        "topic": "Phần II",
        "prompt": "Phòng thiết bị của trường dùng CSDL gồm hai bảng: GIAOVIEN(MaGV, HoTen, ToCM) và PHIEUMUON(SoPhieu, MaGV, TenThietBi, NgayMuon, TinhTrangTra). Mỗi giáo viên có thể mượn thiết bị nhiều lần ở các ngày khác nhau.",
        "statements": [
          {
            "text": "Khi cần truy vấn danh sách thiết bị và ngày mượn, hai trường TenThietBi và NgayMuon được lấy từ bảng PHIEUMUON.",
            "correct": true
          },
          {
            "text": "Trường ToCM (tổ chuyên môn) nằm trong bảng PHIEUMUON.",
            "correct": false
          },
          {
            "text": "Khi giáo viên trả máy chiếu và nhân viên đổi giá trị TinhTrangTra từ 'Đang mượn' thành 'Đã trả', đó là thao tác cập nhật dữ liệu.",
            "correct": true
          },
          {
            "text": "Nếu người thiết kế chọn MaGV làm khóa chính của bảng PHIEUMUON (thay vì SoPhieu), thì mỗi giáo viên sẽ chỉ lưu được tối đa một phiếu mượn trong bảng này.",
            "correct": true
          }
        ],
        "explain": "ToCM thuộc bảng GIAOVIEN – khóa chính không cho phép giá trị MaGV lặp lại ở dòng thứ hai"
      },
      {
        "id": "tin-5-essay-01",
        "type": "essay",
        "section": "Phần III",
        "topic": "Phần III",
        "prompt": "a) Nêu khái niệm cơ sở dữ liệu và hệ cơ sở dữ liệu.\nb) Nêu hai biện pháp bảo mật nhằm kiểm soát truy cập của người dùng và một biện pháp giúp khôi phục dữ liệu khi máy chủ gặp sự cố hỏng ổ cứng.",
        "answerParts": [],
        "review": "Xác thực kiểm tra người đăng nhập là ai. Phân quyền xác định người đó được làm gì. Để khôi phục sau khi hỏng ổ cứng, cần có bản sao lưu ở nơi khác.",
        "notes": "Câu 1 (1,0 điểm):\na) (0,5 điểm) CSDL là tập hợp dữ liệu có liên quan với nhau, được lưu trữ có tổ chức trên hệ thống máy tính để phục vụ khai thác thông tin (0,25). Hệ CSDL gồm CSDL, hệ quản trị CSDL và các phần mềm ứng dụng khai thác CSDL (đối chiếu theo định nghĩa SGK lớp học) (0,25).\nb) (0,5 điểm) Hai biện pháp kiểm soát truy cập người dùng (0,25 – mỗi ý đúng 0,125 hoặc đủ 2 ý được 0,25): xác thực bằng tài khoản/mật khẩu, phân quyền truy cập theo vai trò (hoặc ghi nhật ký truy cập). Một biện pháp khôi phục khi hỏng ổ cứng (0,25): sao lưu dự phòng (backup) định kỳ sang thiết bị lưu trữ khác hoặc đám mây.",
        "reviewPrompt": "a) Nêu khái niệm cơ sở dữ liệu và hệ cơ sở dữ liệu.\nb) Nêu hai biện pháp bảo mật nhằm kiểm soát truy cập của người dùng và một biện pháp giúp khôi phục dữ liệu khi máy chủ gặp sự cố hỏng ổ cứng."
      },
      {
        "id": "tin-5-essay-02",
        "type": "essay",
        "section": "Phần III",
        "topic": "Phần III",
        "prompt": "a) Dựa vào bảng trên, hãy chỉ rõ tên quan hệ, liệt kê các thuộc tính, cho biết bảng hiện có bao nhiêu bộ và nêu ý nghĩa của bộ đầu tiên.\nb) Dùng chính dữ liệu trong bảng trên để giải thích vì sao TenChuyenDe không thể chọn làm khóa chính, còn MaLHP phù hợp làm khóa chính.",
        "answerParts": [],
        "review": "Đối chiếu hai dòng LHP01 và LHP03. Tên chuyên đề giống nhau, còn mã lớp học phần khác nhau. Kiểm tra lại số bộ và các thuộc tính của bảng.",
        "notes": "Câu 2 (1,0 điểm):\na) (0,5 điểm) Tên quan hệ: LOP_HOC_PHAN; các thuộc tính: MaLHP, TenChuyenDe, PhongHoc, SiSo (0,25). Bảng hiện có 3 bộ; bộ đầu tiên cho biết lớp học phần mã LHP01 học chuyên đề Thiết kế Web tại phòng P201 với sĩ số 25 học viên (0,25).\nb) (0,5 điểm) TenChuyenDe bị trùng giá trị 'Thiết kế Web' ở cả dòng LHP01 và LHP03 nên không phân biệt duy nhất được từng bộ (0,25). MaLHP là mã định danh riêng của từng lớp học phần, không trùng lặp và không để trống nên làm khóa chính được (0,25).",
        "reviewPrompt": "Cho bảng dữ liệu LOP_HOC_PHAN tại một trung tâm tin học như sau:\nMaLHP | TenChuyenDe | PhongHoc | SiSo\nLHP01 | Thiết kế Web | P201 | 25\nLHP02 | Cơ sở dữ liệu | P203 | 30\nLHP03 | Thiết kế Web | P205 | 28\na) Dựa vào bảng trên, hãy chỉ rõ tên quan hệ, liệt kê các thuộc tính, cho biết bảng hiện có bao nhiêu bộ và nêu ý nghĩa của bộ đầu tiên.\nb) Dùng chính dữ liệu trong bảng trên để giải thích vì sao TenChuyenDe không thể chọn làm khóa chính, còn MaLHP phù hợp làm khóa chính.",
        "contextBlocks": [
          {
            "type": "text",
            "text": "Cho bảng dữ liệu LOP_HOC_PHAN tại một trung tâm tin học như sau:"
          },
          {
            "type": "table",
            "rows": [
              [
                "MaLHP",
                "TenChuyenDe",
                "PhongHoc",
                "SiSo"
              ],
              [
                "LHP01",
                "Thiết kế Web",
                "P201",
                "25"
              ],
              [
                "LHP02",
                "Cơ sở dữ liệu",
                "P203",
                "30"
              ],
              [
                "LHP03",
                "Thiết kế Web",
                "P205",
                "28"
              ]
            ]
          }
        ]
      },
      {
        "id": "tin-5-essay-03",
        "type": "essay",
        "section": "Phần III",
        "topic": "Phần III",
        "prompt": "Ban tổ chức hội thao học sinh ban đầu lập một bảng gộp duy nhất HOITHAO(MaVDV, HoTen, Lop, MaDoi, TenDoi, GiaoVienPhuTrach). Cách làm này khiến TenDoi và GiaoVienPhuTrach phải nhập lặp lại ở mọi vận động viên cùng đội; khi một đội đổi giáo viên phụ trách phải sửa rất nhiều dòng.\na) Hãy tách bảng trên thành hai bảng (quan hệ) hợp lí để giảm dư thừa dữ liệu; ghi rõ tên từng bảng, các trường, khóa chính của mỗi bảng và khóa ngoài dùng để liên kết.\nb) Dựa trên hai bảng vừa thiết kế, hãy trình bày cách thực hiện hai yêu cầu sau (học sinh được chọn viết câu lệnh SQL hoặc mô tả rõ các bước thao tác và điều kiện trên giao diện phần mềm quản trị CSDL đã học):\n(1) Đổi GiaoVienPhuTrach của đội có mã 'D02' thành 'Cô Lan'.\n(2) Lọc ra danh sách HoTen, Lop của các vận động viên thuộc đội 'D02'.",
        "answerParts": [],
        "review": "Thông tin giáo viên phụ trách chỉ cần lưu một lần ở bảng DOI. Khi đổi giáo viên, cập nhật bảng DOI. Khi tìm vận động viên, lọc bảng VANDONGVIEN theo cùng MaDoi.",
        "notes": "Câu 3 (1,0 điểm):\na) (0,5 điểm) Tách thành hai bảng:\n• DOI(MaDoi, TenDoi, GiaoVienPhuTrach) – khóa chính: MaDoi (0,25).\n• VANDONGVIEN(MaVDV, HoTen, Lop, MaDoi) – khóa chính: MaVDV, khóa ngoài: MaDoi tham chiếu tới DOI(MaDoi) (0,25).\nb) (0,5 điểm) Chấm trọn điểm theo một trong hai cách trình bày:\n• Cách 1 (SQL): (1) UPDATE DOI SET GiaoVienPhuTrach = 'Cô Lan' WHERE MaDoi = 'D02'; (0,25 – giờ chỉ cần sửa đúng 1 dòng trong bảng DOI). (2) SELECT HoTen, Lop FROM VANDONGVIEN WHERE MaDoi = 'D02'; (0,25).\n• Cách 2 (Mô tả thao tác giao diện): (1) Mở bảng DOI, tìm bản ghi có khóa chính MaDoi = 'D02', sửa ô GiaoVienPhuTrach thành 'Cô Lan' và lưu cập nhật (0,25). (2) Tạo truy vấn/bộ lọc trên bảng VANDONGVIEN, chọn hiển thị hai cột HoTen, Lop và đặt điều kiện lọc tại cột MaDoi bằng 'D02' (0,25).",
        "reviewPrompt": "Ban tổ chức hội thao học sinh ban đầu lập một bảng gộp duy nhất HOITHAO(MaVDV, HoTen, Lop, MaDoi, TenDoi, GiaoVienPhuTrach). Cách làm này khiến TenDoi và GiaoVienPhuTrach phải nhập lặp lại ở mọi vận động viên cùng đội; khi một đội đổi giáo viên phụ trách phải sửa rất nhiều dòng.\na) Hãy tách bảng trên thành hai bảng (quan hệ) hợp lí để giảm dư thừa dữ liệu; ghi rõ tên từng bảng, các trường, khóa chính của mỗi bảng và khóa ngoài dùng để liên kết.\nb) Dựa trên hai bảng vừa thiết kế, hãy trình bày cách thực hiện hai yêu cầu sau (học sinh được chọn viết câu lệnh SQL hoặc mô tả rõ các bước thao tác và điều kiện trên giao diện phần mềm quản trị CSDL đã học):\n(1) Đổi GiaoVienPhuTrach của đội có mã 'D02' thành 'Cô Lan'.\n(2) Lọc ra danh sách HoTen, Lop của các vận động viên thuộc đội 'D02'."
      }
    ]
  }
];
