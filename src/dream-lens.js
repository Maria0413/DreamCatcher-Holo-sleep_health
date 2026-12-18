"use strict";

// Local writing prompts. No scores, network calls or outside data.
// Each row pairs a motif with a possible reading, a question, and a fictional
// next moment. The final field, if present, paraphrases a related image in
// https://zh.wikisource.org/zh-hans/周公解夢 (not an authorship claim).
// Return plain text only. Treat ALL fields as untrusted when displaying them.
const DreamLens = (() => {
  const scenes = [
    [
      "chase",
      /追着|追著|追赶|追趕|追杀|追殺|追逐|追上|追我|被追|逃跑|逃命|躲藏|一路狂奔|逃离|逃離|\b(?:chas(?:e|ed|ing)|pursued|running away|ran away|fleeing|hid(?:ing)? from)\b|쫓기|쫓아|도망|추격|뒤쫓/i,
      ["追逐", "Chase", "추격"],
      [
        "也许最累的是一直得跑，连回头看一眼的空隙都没有。",
        "The hardest part might be having to keep moving without a moment to look back.",
        "잠깐 돌아볼 틈도 없이 계속 달려야 하는 게 가장 힘들었을지도 몰라요.",
      ],
      [
        "想起最近一次被催的时刻。是谁在定速度？",
        "Think of the last time you felt rushed. Who set the pace?",
        "최근에 서둘러야 했던 순간을 떠올려 보세요. 누가 속도를 정했나요?",
      ],
      [
        "拐角有间通宵营业的面包店。我推门进去，脚步声留在了门外。",
        "A bakery on the corner is still open. I step inside and the footsteps stay outside.",
        "모퉁이 빵집에 아직 불이 켜져 있다. 문을 열고 들어가자 발소리는 문밖에 남는다.",
      ],
    ],
    [
      "fall",
      /坠落|墜落|掉下来|掉下去|摔下|跌倒|失重|踩空|跌落|跌下|掉下|掉进|掉進|跳楼|跳樓|坠崖|掉落悬崖|\b(?:fell|falling|plummeted|plunged|free fall)\b(?! (?:asleep|in love|ill|apart|behind|out of))|추락|떨어지|떨어졌|발을 헛디/i,
      ["坠落", "Falling", "추락"],
      [
        "这段坠落也许更像一段悬而未决的等待。你知道会落到哪里吗？",
        "The drop may feel like waiting for an outcome. Could you see where you would land?",
        "떨어지는 순간이 결과를 기다리는 시간과 닮았을까요? 어디에 닿을지 보였나요?",
      ],
      [
        "最近有什么事，你很想提前知道结局？",
        "What would you like to know the ending of right now?",
        "요즘 결말을 미리 알고 싶은 일이 있나요?",
      ],
      [
        "下落的速度慢了，像一片叶子。我看清下面是一张正在摊开的地图。",
        "I drift as slowly as a leaf. Below me, a map is unfolding.",
        "나뭇잎처럼 천천히 내려간다. 아래에 지도가 한 장 펼쳐지고 있다.",
      ],
    ],
    [
      "exam",
      /考[试試卷场場核题題官分研]|高考|中考|赶考|交卷|答题|面试|面試|没复习|沒複習|答不出|\b(?:exams?|tests?|finals|interviews?|quiz|pop quiz|unprepared)\b|시험|수능|면접|답안지|기말고사/i,
      ["考试与面试", "Exams & interviews", "시험과 면접"],
      [
        "这可能是个关于评价的梦。最牵动你的是题目本身，还是别人看见你的答案？",
        "This could be about being evaluated. What mattered more, the question or who would see your answer?",
        "평가받는 일과 닿아 있을 수 있어요. 문제 자체와 답을 볼 사람 중 어느 쪽이 더 신경 쓰였나요?",
      ],
      [
        "最近哪一件事，让你仿佛又坐回了考场？",
        "What recent moment put you back in that exam seat?",
        "최근에 다시 시험장에 앉은 듯했던 순간이 있었나요?",
      ],
      [
        "纸翻到背面，只有一道题。请写下你希望被问到的问题。",
        "On the back of the page there is just one task. Write the question you wish someone would ask you.",
        "종이를 뒤집으니 문항이 하나뿐이다. 누군가 내게 물어봐 주었으면 하는 질문을 쓰시오.",
      ],
      [
        "书里把桌上的书卷和仕途联系起来。古人也会把读书和前程放在同一个梦里。",
        "In the old book, a volume on a desk is linked with public office. Study and future prospects share a scene.",
        "옛 해몽서는 책상 위의 책을 벼슬길과 연결했어요. 공부와 앞날이 한 장면에 담겨 있네요.",
      ],
    ],
    [
      "late",
      /迟到|遲到|来不及|來不及|赶不上|趕不上|误[机車车]|错过|錯過|没赶上|沒趕上|赶时间|没搭上|\b(?:running late|too late|i was late|late for|miss(?:ed|ing) (?:the |my |a )?(?:bus|train|flight|plane|deadline))\b|지각|늦었|늦는|놓쳤|놓치/i,
      ["迟到与错过", "Running late", "지각과 놓침"],
      [
        "那份着急也许藏着一个很在意的约定。错过以后，梦里谁会等你？",
        "The rush might point to a commitment you care about. Who in the dream would wait for you?",
        "서두른 마음 뒤에는 소중한 약속이 있을지도 몰라요. 꿈속에서 누가 기다려 줄까요?",
      ],
      [
        "如果时间多出十分钟，最先想做什么？",
        "If you had ten extra minutes, what would you do first?",
        "시간이 십 분 더 생긴다면 가장 먼저 무엇을 하고 싶나요?",
      ],
      [
        "钟面轻轻往回拨了十分钟。口袋里多了一张写着「慢慢来」的小票。",
        "The clock winds back ten minutes. A slip in my pocket reads “Take your time.”",
        "시계가 십 분 뒤로 돌아간다. 주머니에 ‘천천히 와’라고 적힌 쪽지가 생겼다.",
      ],
    ],
    [
      "lost",
      /迷路|找不到路|走丢|走失|走不出|迷宫|迷宮|回不去|找不到出口|找不到家|走错|走錯|\b(?:got lost|was lost|lost my way|maze|labyrinth|find my way|find the exit)\b|길을 잃|길을 못|미로|길을 헤매/i,
      ["迷路", "Losing the way", "길 잃음"],
      [
        "也许你还记得要去哪里，只是不知道该信哪一块路牌。",
        "You may know where you want to go but be unsure which sign to trust.",
        "가고 싶은 곳은 분명한데 어느 이정표를 믿어야 할지 헷갈리는 장면일 수 있어요.",
      ],
      [
        "如果只能问一个人方向，你会问谁？为什么？",
        "If you could ask one person for directions, who would you ask and why?",
        "한 사람에게만 길을 물을 수 있다면 누구에게 묻고 싶나요? 왜일까요?",
      ],
      [
        "我走回同一个路口。这次墙上多了一支粉笔，我把走过的路画了下来。",
        "I reach the same corner again. This time there is chalk on the wall. I trace the route I took.",
        "또 같은 모퉁이다. 이번에는 벽에 분필이 있어 지금까지 걸어온 길을 그려 본다.",
      ],
      [
        "旧书把四面通畅的路和荆棘泥泞的路分开看。回想一下，路本身好走吗？",
        "The old text distinguishes open crossroads from muddy, thorny roads. How did the path feel underfoot?",
        "옛 책에서는 사방이 트인 길과 진흙과 가시가 있는 길을 구분했어요. 발밑의 길은 어땠나요?",
      ],
    ],
    [
      "teeth",
      /牙齿|牙齒|门牙|門牙|掉牙|拔牙|牙掉|牙碎|牙都掉|牙松|掉了.{0,8}颗牙|松牙|\b(?:teeth|tooth|molar|dentist)\b|이빨|치아|이가 빠|어금니|앞니/i,
      ["牙齿", "Teeth", "치아"],
      [
        "牙齿的变化可能让你格外在意自己的声音，或别人看到的表情。",
        "A change in your teeth might bring attention to your voice or how others see your face.",
        "치아가 달라지면서 목소리나 남에게 보이는 표정이 더 신경 쓰였을 수 있어요.",
      ],
      [
        "回想最近一次很想开口的瞬间。当时想说什么？",
        "Recall a moment you wanted to speak up. What were the words?",
        "최근에 말하고 싶었던 순간을 떠올려 보세요. 어떤 말이었나요?",
      ],
      [
        "我对着镜子试着说话。每个字都像一粒小小的珍珠，稳稳落在掌心。",
        "I try speaking into a mirror. Each word lands like a small pearl in my hand.",
        "거울을 보며 말을 해 본다. 한 글자씩 작은 진주가 되어 손바닥에 내려앉는다.",
      ],
      [
        "旧书分别写了牙齿脱落和掉牙后长出新牙两种情景。可以借这个区别，看看梦停在了哪一步。",
        "The old text separates losing a tooth from seeing a new one grow. At what point did the scene stop?",
        "옛 책은 이가 빠지는 장면과 새 이가 나는 장면을 구분해요. 꿈은 어느 순간에 멈췄나요?",
      ],
    ],
    [
      "deceased",
      /去世|过世|過世|已故|离世|離世|逝去|亡故|已逝|死去的|\b(?:deceased|passed away|late (?:mother|father|friend|grandmother|grandfather)|who died)\b|돌아가신|세상을 떠난|고인/i,
      ["故人", "Someone who died", "세상을 떠난 사람"],
      [
        "梦也许留住了对方一个很平常的动作。那一刻你最想多停留多久？",
        "The dream may have held on to an ordinary gesture. How long would you have liked to stay in that moment?",
        "꿈에 그 사람의 평소 몸짓 하나가 남았을 수도 있어요. 그 순간에 얼마나 더 머물고 싶었나요?",
      ],
      [
        "有什么声音、气味或日常小事，会让你想起对方？",
        "What sound, smell or daily ritual reminds you of them?",
        "어떤 소리나 냄새, 일상의 작은 일이 그 사람을 떠올리게 하나요?",
      ],
      [
        "我把这一刻夹进一本书里。合上书时，一条细细的书签还露在外面。",
        "I press this moment between two pages. When I close the book, a thin ribbon still marks the place.",
        "이 순간을 책장 사이에 끼워 둔다. 책을 덮어도 가느다란 책갈피가 살짝 보인다.",
      ],
      [
        "旧书里有梦见已故长辈的记载。这样的重逢也曾被人珍重地写下。",
        "Dreams of meeting a departed elder appear in the old book. Others have also felt such reunions were worth recording.",
        "옛 책에도 세상을 떠난 어른을 만나는 꿈이 실려 있어요. 이런 재회를 글로 남긴 사람들이 있었네요.",
      ],
    ],
    [
      "ex",
      /前任|前男友|前女友|初恋|初戀|前夫|前妻|分手|\b(?:my ex|ex[- ](?:wife|husband|boyfriend|girlfriend|partner)|first love|broke up)\b|전남친|전여친|전 (?:남자친구|여자친구|애인)|헤어진|첫사랑/i,
      ["旧情", "Past relationship", "지나간 인연"],
      [
        "这次重逢也许让你想起当时的自己。那时候的你和现在有什么不同？",
        "This meeting might bring back the person you were then. What is different about you today?",
        "다시 만난 장면에 그 시절의 내 모습이 담겨 있을지도 몰라요. 지금과 무엇이 달라졌나요?",
      ],
      [
        "想到那段日子，最先浮现的是哪一件小事？",
        "Which small detail comes back first when you think of those days?",
        "그때를 생각하면 어떤 사소한 일이 가장 먼저 떠오르나요?",
      ],
      [
        "一张旧照片从书页间滑出来。我翻到背面，给那时的自己写了一句近况。",
        "An old photo slips from a book. On the back I write a line to my younger self about today.",
        "책에서 오래된 사진이 미끄러져 나온다. 뒷면에 그때의 나에게 보내는 요즘 소식을 한 줄 적는다.",
      ],
    ],
    [
      "snake",
      /蛇|\b(?:snakes?|serpents?|cobra|python|viper)\b|뱀/i,
      ["蛇", "Snake", "뱀"],
      [
        "在这幅画面里，距离也许比蛇本身更值得留意。你看得见它，它看得见你吗？",
        "Distance may matter here. You could see the snake. Could it see you?",
        "이 장면에서는 거리가 중요할 수도 있어요. 나는 뱀을 봤는데 뱀도 나를 봤나요?",
      ],
      [
        "第一次对蛇留下印象是什么时候？是听来的故事，还是亲眼见过？",
        "What is your first memory of a snake, in a story or in real life?",
        "뱀을 처음 기억하게 된 건 이야기에서였나요, 직접 봤을 때였나요?",
      ],
      [
        "草丛安静下来，地上留着一条蜿蜒的线。我沿着它看去，尽头是一朵白花。",
        "The grass goes quiet. A winding line in the earth leads my eyes to a white flower.",
        "풀숲이 조용해진다. 땅에 남은 구불구불한 선 끝에 흰 꽃 한 송이가 보인다.",
      ],
      [
        "《周公解梦》把蛇化成龙和得到帮助联系起来。你的梦里，蛇有没有变化？",
        "The old book links a snake turning into a dragon with receiving help. Did the snake change in your dream?",
        "주공해몽에서는 뱀이 용으로 변하는 장면을 도움과 연결해요. 꿈속에서 뱀의 모습이 달라졌나요?",
      ],
    ],
    [
      "flight",
      /飞翔|飛翔|飞起来|飛起來|飞上|飛上|飞行(?!员|器)|在飞|在飛|会飞|會飛|飞了起来|悬浮|漂浮在空|\b(?:flying|fly|flew|soaring|floating in the air)\b|날아|날고|하늘을 나는|공중에 뜨/i,
      ["飞翔", "Flying", "날기"],
      [
        "从空中看，熟悉的东西都变小了。也许你很想换个距离看一件事。",
        "Familiar things shrink from the air. You might want some distance from a situation.",
        "위에서 보면 익숙한 것도 작아져요. 한 걸음 떨어져서 보고 싶은 일이 있을까요?",
      ],
      [
        "飞过去时，最想在哪个地方多停一会儿？",
        "Where would you linger on your way over?",
        "어디를 지날 때 좀 더 머물고 싶나요?",
      ],
      [
        "我在屋顶上方停住。一阵上升的暖风，托起了一封没有地址的信。",
        "I hover above the roofs. A warm current lifts a letter with no address.",
        "지붕 위에 잠시 머문다. 따뜻한 바람이 주소 없는 편지를 띄워 올린다.",
      ],
      [
        "《周公解梦》把飞上天空与富贵联系在一起。你自己最看重的是高度，还是自由？",
        "The old book pairs flight into the sky with prosperity. Did you value the height or the freedom?",
        "주공해몽은 하늘로 오르는 꿈을 부귀와 연결해요. 높이와 자유 중 어느 쪽이 더 소중했나요?",
      ],
    ],
    [
      "water",
      /^海(?:$|\s)|大海|海[水洋面浪边邊底里裡上岸啸嘯滩灘]|[在看向到片入见見]海|波浪|[江河湖潭溪](?!南|北|州|西|东|口区)|池塘|温泉|泉水|水(?!果|平|饺|泥|彩|杯|壶|管|龙头|晶)|游泳|涨潮|退潮|溺[死亡]|\b(?:ocean|sea|beach|waves?|lakes?|rivers?|pools?|water|underwater|flood(?:ed)?|swimming|swam|drown(?:ed|ing)?|tsunami|tide)\b|바다|파도|수영|호수|강물|강가|홍수|물속|물에|물가|물결|물이 차/i,
      ["水与海", "Water", "물과 바다"],
      [
        "水可以托住人，也会把人推远。梦里的你能决定往哪边去吗？",
        "Water can hold you up or carry you away. Could you choose your direction?",
        "물은 몸을 띄워 주기도 하고 떠밀기도 해요. 어느 쪽으로 갈지 정할 수 있었나요?",
      ],
      [
        "这片水像你去过的哪个地方？当时谁和你在一起？",
        "Which real place did this water resemble? Who was there with you?",
        "이 물은 가 본 곳 중 어디를 닮았나요? 그때 누구와 함께했나요?",
      ],
      [
        "水面上漂来一只纸船。我伸出手，它在我指尖打了个转。",
        "A paper boat drifts over and turns in a circle at my fingertips.",
        "종이배 한 척이 물 위로 흘러와 손끝에서 한 바퀴 돈다.",
      ],
      [
        "旧书把在水中自在游动视作好景象。回到自己的梦，水给你的感觉怎样？",
        "Moving at ease in water is a welcome image in the old text. How did the water feel to you?",
        "옛 책에서는 물속에서 자유롭게 움직이는 장면을 좋게 여겼어요. 꿈속의 물은 어떤 느낌이었나요?",
      ],
    ],
    [
      "travel",
      /火车|火車|列车|列車|地铁|地鐵|车站|車站|末班车|末班車|末班|最后一班车|赶车|趕車|公交|巴士|高铁|高鐵|机场|機場|航班|飞机|飛機|旅行|开车|船|坐车|坐車|\b(?:trains?|stations?|subway|platform|buses|bus|flight|planes?|airport|travel|cars?|driving|boat|ship|ferry)\b|기차|막차|열차|지하철|버스|비행기|공항|여행|운전|자동차|정류장/i,
      ["旅途", "Travel", "여행"],
      [
        "这次出发也许有两面，想去的地方和舍不得离开的地方。哪边更清楚？",
        "A departure can hold both a destination and a place you miss. Which was clearer?",
        "떠나고 싶은 곳과 두고 오기 아쉬운 곳이 함께 있을 수 있어요. 어디가 더 선명했나요?",
      ],
      [
        "最近有没有一趟你想去却还没动身的旅程？",
        "Is there a trip you have been putting off?",
        "요즘 미뤄 둔 여행이 있나요?",
      ],
      [
        "广播里响起一段熟悉的旋律。下一站的名字竟然是我小时候住过的街道。",
        "A familiar tune plays over a loudspeaker. The next stop has the name of my childhood street.",
        "안내 방송에서 익숙한 곡이 흘러나온다. 다음 정거장 이름은 어릴 적 살던 거리다.",
      ],
      [
        "古书写车时，特意区分了车走得动和走不动。你的旅程顺畅吗？",
        "The old text distinguishes a moving carriage from one that stalls. How smoothly did your journey go?",
        "옛 기록은 수레가 갈 때와 멈출 때를 구분해요. 꿈속 여정은 순조로웠나요?",
      ],
    ],
    [
      "school",
      /学校|學校|大学|大學|中学|中學|小学|小學|校园|校園|教室|老师|老師|同学|同學|上课|上課|作业|作業|宿舍|\b(?:school|campus|classroom|university|college|homework|classmates?|teacher|dorm)\b|학교|교실|학원|선생님|동창|숙제/i,
      ["校园", "School", "학교"],
      [
        "重回校园可能带回了当时的角色。梦里你还是从前的年纪吗？",
        "School may bring back a role you once had. How old were you in the dream?",
        "학교에 돌아가 예전의 역할을 다시 맡은 걸까요? 꿈속 나이도 그때와 같았나요?",
      ],
      [
        "如果回到以前的教室，你会坐到谁旁边？",
        "Who would you sit next to in your old classroom?",
        "예전 교실로 돌아간다면 누구 옆에 앉고 싶나요?",
      ],
      [
        "下课铃响了。黑板上慢慢浮出一张我当年没画完的画。",
        "The bell rings. A drawing I never finished at school slowly appears on the board.",
        "종이 울린다. 칠판에 그때 못다 그린 그림이 서서히 나타난다.",
      ],
      [
        "旧书用读书的身影来写聪慧。梦里有没有一件你仍想学会的事？",
        "In the old book, a reader evokes intelligence. Is there anything you still want to learn?",
        "옛 책은 책을 읽는 모습을 총명함과 연결해요. 아직 배우고 싶은 게 있나요?",
      ],
    ],
    [
      "family",
      /家人|亲人|親人|妈妈|媽媽|我妈|我爸|母亲|母親|爸爸|父亲|父親|爸妈|爸媽|父母|姥姥|姥爷|外婆|外公|爷爷|爺爺|奶奶|姐姐|弟弟|妹妹|哥哥|女儿|儿子|\b(?:family|mum|mom|dad|mama|mother|father|parents?|grandparents?|grandma|grandmother|grandpa|grandfather|sister|brother|son|daughter)\b|가족|부모|엄마|아빠|어머니|아버지|할머니|할아버지|언니|동생|누나/i,
      ["家人", "Family", "가족"],
      [
        "这个熟悉的人也许带回了一种老习惯。梦里谁在照顾谁？",
        "A familiar face may bring back a familiar role. Who was looking after whom?",
        "익숙한 얼굴과 함께 예전의 역할이 돌아왔을까요? 누가 누구를 돌봤나요?",
      ],
      [
        "听到家人的声音，最先想起哪句口头禅？",
        "What familiar phrase do you hear in their voice?",
        "그 목소리로 자주 듣던 말이 무엇인가요?",
      ],
      [
        "桌上摆着一本相册。最后一页空着，旁边是一支蓝笔。",
        "An album lies on the table. The last page is empty, a blue pen beside it.",
        "탁자에 앨범이 놓여 있다. 빈 마지막 장 옆에는 파란 펜이 있다.",
      ],
    ],
    [
      "door",
      /一扇[^\n]{0,10}[门門]|扇门|门口|开门|木门|門口|開門|[门門]锁|[大房前後后铁鐵]门|[门門]开|推门|敲门|关门|^[门門](?:$|\s)|\b(?:doors?|doorways?|gates?|doorbell|doorknob)\b|현관문|문으로|문고리|문을 (?:열|두드|닫)|문이 (?:열|닫)/i,
      ["门", "Door", "문"],
      [
        "这扇门划出了一条界线。你更想走进去，还是想让谁留在外面？",
        "The door marks a boundary. Did you want to step inside or to keep someone out?",
        "이 문은 경계가 될 수 있어요. 안으로 들어가고 싶었나요, 누군가 들어오지 않길 바랐나요?",
      ],
      [
        "如果门后是某个你熟悉的地方，最先会闻到什么味道？",
        "If somewhere familiar were behind that door, what would you smell first?",
        "문 뒤가 익숙한 곳이라면 어떤 냄새가 제일 먼저 날까요?",
      ],
      [
        "门缝下滑出一把纸钥匙。我把它展开，里面画着门另一边的景色。",
        "A paper key slides under the door. Unfolded, it shows a drawing of the other side.",
        "문틈으로 종이 열쇠가 밀려 나온다. 펼쳐 보니 문 너머의 풍경이 그려져 있다.",
      ],
      [
        "《周公解梦》以门户受阻来说事情难以推进。你的门是敞开的，还是需要钥匙？",
        "The old text links a blocked doorway with stalled plans. Was the door open or did it need a key?",
        "주공해몽은 막힌 문을 더디게 진행되는 일과 연결해요. 문이 열려 있었나요, 열쇠가 필요했나요?",
      ],
    ],
    [
      "rain",
      /下雨|雨[水伞傘滴天中后後声聲]|[大暴小淋阵陣]雨|打雷|雷声|\b(?:rain(?:ing|ed|storm|drops?)?|thunder|storm|umbrella)\b|폭우|소나기|빗소리|비가 내|비가 오|우산|천둥/i,
      ["风雨", "Rain", "비"],
      [
        "在雨里，停下来等一等和继续往前走都说得通。梦里的你有没有选择？",
        "Rain can invite a pause or make you hurry on. Did you have a choice?",
        "비가 오면 쉬어 가거나 서두를 수도 있죠. 꿈속에서는 선택할 수 있었나요?",
      ],
      [
        "记得哪一次和别人共撑一把伞吗？",
        "Do you remember sharing an umbrella with someone?",
        "누군가와 우산을 같이 쓴 기억이 있나요?",
      ],
      [
        "雨停了，屋檐还在滴水。我踩过一个水洼，听到一声清脆的琴音。",
        "The rain stops but the eaves are still dripping. I step in a puddle and hear a single piano note.",
        "비가 그치고 처마 끝에 물방울이 맺혔다. 물웅덩이를 밟자 피아노 소리가 난다.",
      ],
      [
        "古书把雨过天晴和忧愁消散放在一起。你的梦里天色有变吗？",
        "The old text pairs clearing skies after rain with easing worries. Did your sky change?",
        "옛 책은 비가 갠 하늘을 걱정이 가시는 모습과 나란히 놓아요. 꿈속 하늘도 달라졌나요?",
      ],
    ],
    [
      "bridge",
      /桥|橋|\bbridges?\b|다리를 건너|다리 위|육교/i,
      ["桥", "Bridge", "다리"],
      [
        "在两端之间，哪一边更让你牵挂？桥也许把两种愿望放到了一起。",
        "A bridge can connect two wishes. Which end drew your attention?",
        "다리가 두 가지 바람을 이어 주는 걸까요? 어느 쪽이 마음에 더 남았나요?",
      ],
      [
        "要请一个人一起过桥，你会叫谁？",
        "Who would you invite to cross with you?",
        "함께 다리를 건너자고 누구를 부르고 싶나요?",
      ],
      [
        "我把手放到栏杆上，整座桥像琴弦一样轻轻响起来。",
        "When I touch the railing, the whole bridge hums like a guitar string.",
        "난간에 손을 얹으니 다리 전체가 기타 줄처럼 가볍게 울린다.",
      ],
      [
        "古书把修桥和和睦联系起来。现实里有没有一段关系，你想再走近一点？",
        "The old book associates mending a bridge with harmony. Would you like to be closer to someone?",
        "옛 책은 다리를 고치는 일을 화목함과 연결해요. 조금 더 가까워지고 싶은 사람이 있나요?",
      ],
    ],
    [
      "home",
      /老家|房子|房间|房間|卧室|回家|家里|家裡|老宅|旧屋|屋子|搬家|公寓|家门|\b(?:house|apartment|room|bedroom|home|kitchen|attic)\b|집에|집이|우리 집|본가|고향|부엌|아파트|침실/i,
      ["家与房间", "Home & rooms", "집과 방"],
      [
        "熟悉的房间里，哪一样东西和记忆里不同？它也许提示了一处你在意的变化。",
        "What was different from the room you remember? It might point to a change that matters to you.",
        "기억 속 방과 달라진 점이 있나요? 마음에 걸리는 변화가 거기 있을지도 몰라요.",
      ],
      [
        "如果只能从那里带回一件东西，你会拿什么？",
        "What one thing would you take home from there?",
        "그곳에서 한 가지만 가져온다면 뭘 고르겠어요?",
      ],
      [
        "我挪开书架，在背后发现一扇小窗。窗外竟然是另一个季节。",
        "Behind the bookcase I find a small window. Outside, it is a different season.",
        "책장 뒤에 작은 창이 있다. 창밖은 다른 계절이다.",
      ],
      [
        "旧书把修葺一新的房屋看作好景象。你想保留原样，还是改动一处？",
        "The old text welcomes a house made new. What would you keep or change?",
        "옛 책에서는 새로 단장한 집을 반겼어요. 그대로 둘 것과 바꾸고 싶은 게 있나요?",
      ],
    ],
    [
      "work",
      /同事|工作|上班|老板|老闆|领导|加班|辞职|开会|公司|办公室|\b(?:office|boss|colleagues?|coworker|workplace|meeting|deadline|at work|job)\b|직장|사무실|회사|동료|야근|상사|출근/i,
      ["工作", "Work", "일"],
      [
        "梦里也许还留着一件没收尾的事。你想完成它，还是想有人分担？",
        "Something may still feel unfinished. Do you want to finish it or share the load?",
        "아직 끝나지 않은 일이 마음에 남았을까요? 마치고 싶나요, 나누고 싶나요?",
      ],
      [
        "最近一次下班后还在想的，是哪段对话？",
        "Which conversation followed you home from work?",
        "퇴근 후에도 떠오른 대화가 있었나요?",
      ],
      [
        "桌面上的文件折成纸飞机，一架接一架从窗口飞走了。",
        "The papers on my desk fold into planes and glide out the window one by one.",
        "책상 위 서류들이 종이비행기로 접혀 하나씩 창밖으로 날아간다.",
      ],
    ],
    [
      "fire",
      /大火|火灾|火災|着火(?!车|車)|著火(?!车|車)|火焰|火光|燃烧|燃燒|起火|\b(?:fire|flames?|burning|wildfire)\b|화재|불길|불이 나|불이 났|불꽃/i,
      ["火", "Fire", "불"],
      [
        "火既能照亮，也能让人想后退。你在梦里离它多远？",
        "A flame lights a scene and can also make you step back. How close were you?",
        "불은 주변을 밝히기도 하고 물러서게도 해요. 얼마나 가까이 있었나요?",
      ],
      [
        "想起最近一次看见火光的地方，哪里和梦里相似？",
        "Where did you last see firelight? What felt similar?",
        "최근 불빛을 본 곳과 꿈속 장면은 어떻게 닮았나요?",
      ],
      [
        "远处的火光化作一盏盏纸灯，沿着小路依次亮起。",
        "The distant glow becomes a line of paper lanterns lighting up along a path.",
        "멀리 보이던 불빛이 종이등으로 변해 길을 따라 차례로 켜진다.",
      ],
      [
        "《周公解梦》把举火赶路和一路通畅联系起来。那束光照见了什么？",
        "The old text links walking by torchlight with a clear path. What did the light reveal?",
        "주공해몽은 횃불을 든 걸음을 순조로운 길과 연결해요. 불빛에 무엇이 보였나요?",
      ],
    ],
    [
      "pet",
      /猫|貓|狗|小犬|宠物|寵物|\b(?:cats?|kittens?|dogs?|pupp(?:y|ies)|pets?)\b|고양이|강아지|반려동물|반려견/i,
      ["猫狗与宠物", "Pets", "반려동물"],
      [
        "梦里这份陪伴有多近？有时一只小动物靠近的方式，会让人想起某段关系。",
        "How close was this companion? The way an animal approaches can recall a relationship.",
        "얼마나 가까이 있었나요? 동물이 다가오는 모습에서 어떤 관계가 떠오르기도 해요.",
      ],
      [
        "它的一个小动作像谁？",
        "Who does one of its small gestures remind you of?",
        "작은 몸짓 하나가 누구를 떠올리게 하나요?",
      ],
      [
        "地上印出一串小脚印。我跟到尽头，发现一块晒得暖烘烘的毯子。",
        "Tiny prints appear on the floor. I follow them to a blanket warm from the sun.",
        "바닥에 작은 발자국이 생겼다. 따라가 보니 햇살에 데워진 담요가 있다.",
      ],
      [
        "旧书写到猫捕鼠和狗吠。回想一下，你梦里的动物在做什么？",
        "The old book describes a cat hunting mice and a dog barking. What was your animal doing?",
        "옛 책에는 쥐를 잡는 고양이와 짖는 개가 나와요. 꿈속 동물은 무엇을 했나요?",
      ],
    ],
  ];

  const feelings = {
    calm: [
      "醒来的平静，和梦里一样吗？",
      "Did you feel as calm in the dream as you did on waking?",
      "꿈속에서도 깨어났을 때처럼 평온했나요?",
    ],
    happy: [
      "醒来时的开心，最想留在哪一幕？",
      "Which scene would you keep for the joy you felt on waking?",
      "깨어났을 때의 기쁨을 어느 장면에 간직하고 싶나요?",
    ],
    afraid: [
      "醒来还有些害怕，可以先想想哪里让你觉得安全。",
      "If the fear lingers, you can start with a place that feels safe.",
      "깨어나서도 무서웠다면 안전하다고 느끼는 곳부터 떠올려 봐도 좋아요.",
    ],
    sad: [
      "带着难过醒来，最希望有人听懂哪一句话？",
      "Waking up sad, what do you wish someone understood?",
      "슬픈 마음으로 깨어났을 때 누가 어떤 말을 알아주길 바랐나요?",
    ],
    angry: [
      "醒来时的气愤，或许值得用一句「我希望」来表达。",
      "You might put the anger you woke up with into a sentence beginning “I wish”.",
      "깨어났을 때의 화를 ‘나는 이랬으면 좋겠어’로 표현해 봐도 좋아요.",
    ],
    confused: [
      "带着疑惑醒来，可以先把梦中最不合常理的地方圈出来。",
      "If you woke puzzled, start by circling what made the least sense.",
      "깨어나 어리둥절했다면 가장 앞뒤가 맞지 않는 부분에 표시해 보세요.",
    ],
    relieved: [
      "醒来松了口气，是哪一件事终于可以放下了？",
      "What could you finally let go of when you woke up relieved?",
      "안도하며 깨어났을 때 무엇을 비로소 내려놓을 수 있었나요?",
    ],
  };
  const excerpt = (s, n = 38) => {
    const chars = Array.from(
      (s || "")
        .trim()
        .replace(/\s+/g, " ")
        .slice(0, 2 * n + 2),
    );
    return chars.length > n ? chars.slice(0, n).join("") + "…" : chars.join("");
  };
  function read(entry, lang = "zh") {
    const i = lang === "en" ? 1 : lang === "ko" ? 2 : 0;
    const say = (...variants) => variants[i];
    const quote = (s) => say("「" + s + "」", "“" + s + "”", "‘" + s + "’");
    const body = (entry.body || "").trim();
    const cue = (entry.cue || "").trim();
    const title = (entry.title || "").trim();
    const context = [body, title].join("\n");
    // A user-selected detail takes precedence, even if it has no dictionary entry.
    const hits = scenes.filter((s) => s[1].test(cue) || s[1].test(context));
    const primary = cue ? hits.find((s) => s[1].test(cue)) : hits[0];
    if (primary) {
      hits.splice(hits.indexOf(primary), 1);
      hits.unshift(primary);
    }
    const motifs = hits.map((s) => ({ id: s[0], label: s[2][i] }));
    const parts = body
      .split(/[。！？.!?…\n]+/u)
      .map((s) => s.trim())
      .filter(Boolean);
    const detail =
      parts.find((s) => primary && primary[1].test(s)) || parts[parts.length - 1] || title || body;
    const focus = excerpt(cue || detail) || say("那一刻", "that moment", "그 순간");
    const anchor = quote(focus);
    const intro = say(
      "你写到" + anchor + "。",
      "You wrote " + anchor + ". ",
      anchor + "에 잠시 머물러 볼까요? ",
    );
    const idea = primary
      ? primary[3][i]
      : say(
          "也许这幅画面留住了一种还没说出口的感觉。假如删去这个细节，梦里会少了什么？",
          "This scene might hold a feeling you have yet to name. What would disappear from the dream if you left this detail out?",
          "아직 이름 붙이지 못한 감정이 이 장면에 남아 있을 수 있어요. 이 부분을 지우면 꿈에서 무엇이 사라질까요?",
        );
    const mood = Object.hasOwn(feelings, entry.emotion) ? feelings[entry.emotion][i] : "";
    const reflection = intro + idea + (mood ? (i ? " " : "") + mood : "");
    const folkScene = hits.find((s) => s[6]);
    const folk = folkScene
      ? folkScene[6][i]
      : say(
          "本地收录的《周公解梦》意象里没有贴切的对应。不妨问问，家乡有没有关于" + anchor + "的说法？",
          "There is no close parallel in this small selection from Zhougong. Is there a story about " +
            anchor +
            " where you grew up?",
          "여기 실린 주공해몽의 소재 중에는 꼭 맞는 예가 없어요. " +
            anchor +
            "에 대해 어릴 때 들은 이야기가 있나요?",
        );
    const remembered = excerpt(entry.association);
    const association = remembered
      ? say(
          "从" + anchor + "你想到了" + quote(remembered) + "。两幕里最像的地方是什么？又有什么不一样？",
          "You connected " +
            anchor +
            " with " +
            quote(remembered) +
            ". Where do the two scenes overlap and where do they differ?",
          anchor +
            "에서 " +
            quote(remembered) +
            "까지, 두 장면의 어떤 점이 닮았고 또 어떤 점이 다른가요?",
        )
      : say("回到" + anchor + "。", "Go back to " + anchor + ". ", anchor + " 장면을 떠올려 보세요. ") +
        (primary
          ? primary[4][i]
          : say(
              "先写下脑海里冒出的三个词，选一个。最近什么时候，它也出现在了你的生活里？",
              "Write the first three words that come to mind. Pick one. When did it last turn up in your life?",
              "떠오르는 단어 세 개 중 하나를 고르세요. 최근 일상에서 그 단어를 언제 만났나요?",
            ));
    const ending = parts[parts.length - 1] || focus;
    const last = quote(excerpt(ending));
    const nextScene = cue ? primary : hits.find((s) => s[1].test(ending)) || primary;
    const continuations = [
      say(
        "梦停在了" + last + "。下一秒，",
        "The dream paused at " + last + ". Here is what happens next. ",
        last + " 다음 장면이다. ",
      ) +
        (nextScene
          ? nextScene[5][i]
          : say(
              "画面慢慢亮起来。原先没注意的角落里，有人给我留了一张小纸条。",
              "The scene brightens. In a corner I missed, someone has left a note for me.",
              "장면이 서서히 밝아진다. 미처 보지 못한 구석에 누군가 쪽지를 남겼다.",
            )),
      say(
        "我对着" +
          anchor +
          "按下暂停。四周安静下来，只有我的影子还在动。它朝我招招手，指向一条我没走过的小路。",
        "I press pause at " +
          anchor +
          ". Everything falls still except my shadow. It waves me over and points to a path I have never taken.",
        anchor +
          "에서 일시 정지를 누른다. 그림자만 움직인다. 내게 손짓하더니 한 번도 가지 않은 길을 가리킨다.",
      ),
      say(
        "多年以后，我在旧书摊翻到一本绘本。翻开第一页，画的正是" +
          anchor +
          "。下一页空着，书里夹着一支我最喜欢的彩笔。",
        "Years later I find a picture book at a stall. The first page shows " +
          anchor +
          ". The next page is blank. Tucked inside is a pencil in my favorite color.",
        "몇 년 뒤 헌책방에서 그림책 한 권을 발견한다. 첫 장에는 " +
          anchor +
          "의 모습이 그려져 있다. 다음 장은 비어 있고 내가 좋아하는 색연필이 꽂혀 있다.",
      ),
    ];
    const continuation = continuations[entry.variant === 1 ? 1 : entry.variant === 2 ? 2 : 0];
    const otherAngles = hits
      .filter((s) => s !== primary)
      .slice(0, 3)
      .map((s) => ({ label: s[2][i], idea: s[3][i], question: s[4][i] }));
    return { motifs, focus, reflection, folk, association, continuation, otherAngles };
  }
  return { read };
})();
if (typeof module !== "undefined" && module.exports) module.exports = DreamLens;
