// 筛选和分类按钮交互
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // 移除其他按钮的active状态
                e.target.parentNode.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                // 添加当前按钮的active状态  
                e.target.classList.add('active');
            });
        });

        document.querySelectorAll('.category-item').forEach(item => {
            item.addEventListener('click', (e) => {
                // 移除其他项目的active状态
                e.currentTarget.parentNode.querySelectorAll('.category-item').forEach(i => i.classList.remove('active'));
                // 添加当前项目的active状态
                e.currentTarget.classList.add('active');
            });
        });

        // 控制按钮通用交互
        document.querySelectorAll('.control-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                btn.style.transform = 'scale(0.95)';
                setTimeout(() => {
                    btn.style.transform = 'translateY(-3px)';
                }, 100);
            });
        });<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>日语新闻学习 - 升级版UI组件库</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
            min-height: 100vh;
            padding: 20px;
        }

        .container {
            max-width: 1200px;
            margin: 0 auto;
        }

        .section {
            background: rgba(255, 255, 255, 0.9);
            border-radius: 24px;
            padding: 32px;
            margin-bottom: 32px;
            backdrop-filter: blur(10px);
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
        }

        .section-title {
            font-size: 28px;
            font-weight: 700;
            margin-bottom: 24px;
            color: #2c3e50;
            text-align: center;
        }

        /* RSS来源筛选器 */
        .source-filters {
            display: flex;
            gap: 12px;
            margin-bottom: 24px;
            flex-wrap: wrap;
            justify-content: center;
        }

        .filter-btn {
            padding: 8px 16px;
            border: none;
            border-radius: 20px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
            background: rgba(255, 255, 255, 0.8);
            color: #2c3e50;
        }

        .filter-btn.active {
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }

        .filter-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        }

        /* 分类导航 */
        .category-nav {
            display: flex;
            gap: 8px;
            margin-bottom: 24px;
            overflow-x: auto;
            padding: 8px 0;
        }

        .category-item {
            min-width: 100px;
            padding: 12px 20px;
            background: white;
            border-radius: 16px;
            text-align: center;
            cursor: pointer;
            transition: all 0.3s ease;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
            position: relative;
        }

        .category-item:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
        }

        .category-item.active {
            background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
            color: #2c3e50;
        }

        .category-icon {
            font-size: 20px;
            margin-bottom: 4px;
        }

        .category-name {
            font-size: 12px;
            font-weight: 600;
        }

        .category-count {
            position: absolute;
            top: -4px;
            right: -4px;
            background: #e17055;
            color: white;
            font-size: 10px;
            padding: 2px 6px;
            border-radius: 10px;
            min-width: 16px;
            text-align: center;
        }

        /* 新闻卡片网格 */
        .news-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
            gap: 20px;
            margin-bottom: 32px;
        }

        /* 带图片的新闻卡片 */
        .news-card-enhanced {
            background: white;
            border-radius: 20px;
            overflow: hidden;
            transition: all 0.3s ease;
            cursor: pointer;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
            position: relative;
        }

        .news-card-enhanced:hover {
            transform: translateY(-6px);
            box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2);
        }

        .card-image-container {
            position: relative;
            height: 160px;
            overflow: hidden;
        }

        .card-image {
            width: 100%;
            height: 100%;
            object-fit: cover;
            transition: transform 0.3s ease;
        }

        .news-card-enhanced:hover .card-image {
            transform: scale(1.05);
        }

        .card-overlay {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.4) 100%);
        }

        .card-source-badge {
            position: absolute;
            top: 12px;
            left: 12px;
            background: rgba(255, 255, 255, 0.9);
            backdrop-filter: blur(10px);
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 600;
            color: #2c3e50;
        }

        .card-category-badge {
            position: absolute;
            top: 12px;
            right: 12px;
            padding: 4px 8px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 600;
            color: white;
            backdrop-filter: blur(10px);
        }

        .card-category-badge.politics {
            background: rgba(255, 107, 107, 0.9);
        }

        .card-category-badge.economy {
            background: rgba(116, 185, 255, 0.9);
        }

        .card-category-badge.sports {
            background: rgba(85, 239, 196, 0.9);
        }

        .card-category-badge.tech {
            background: rgba(162, 155, 254, 0.9);
        }

        .card-category-badge.entertainment {
            background: rgba(255, 177, 66, 0.9);
        }

        .card-content {
            padding: 20px;
        }

        .card-title-enhanced {
            font-size: 16px;
            font-weight: 700;
            color: #2c3e50;
            line-height: 1.4;
            margin-bottom: 12px;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
        }

        .card-meta {
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 12px;
            color: #7f8c8d;
            margin-bottom: 12px;
        }

        .card-meta-item {
            display: flex;
            align-items: center;
            gap: 4px;
        }

        .card-summary {
            font-size: 14px;
            color: #636e72;
            line-height: 1.5;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            margin-bottom: 16px;
        }

        .card-actions {
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .card-difficulty {
            padding: 4px 8px;
            border-radius: 8px;
            font-size: 11px;
            font-weight: 600;
        }

        .card-difficulty.beginner {
            background: #d4edda;
            color: #155724;
        }

        .card-difficulty.intermediate {
            background: #fff3cd;
            color: #856404;
        }

        .card-difficulty.advanced {
            background: #f8d7da;
            color: #721c24;
        }

        .card-stats {
            display: flex;
            gap: 8px;
            font-size: 11px;
            color: #7f8c8d;
        }

        .card-stats span {
            display: flex;
            align-items: center;
            gap: 2px;
        }

        /* 阅读界面增强 */
        .reading-interface-enhanced {
            display: grid;
            grid-template-columns: 1fr 320px;
            gap: 32px;
            margin-bottom: 32px;
        }

        .article-header-enhanced {
            margin-bottom: 24px;
            padding-bottom: 20px;
            border-bottom: 1px solid #eee;
        }

        .article-source-info {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 16px;
        }

        .source-avatar {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background: linear-gradient(135deg, #667eea, #764ba2);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: 600;
        }

        .source-details h4 {
            font-size: 14px;
            font-weight: 600;
            color: #2c3e50;
            margin-bottom: 2px;
        }

        .source-details p {
            font-size: 12px;
            color: #7f8c8d;
        }

        .article-categories {
            display: flex;
            gap: 8px;
            margin-bottom: 16px;
        }

        .article-tag {
            padding: 4px 12px;
            background: #f8f9fa;
            border-radius: 12px;
            font-size: 12px;
            color: #495057;
            border: 1px solid #dee2e6;
        }

        /* 侧边栏增强 */
        .sidebar-enhanced {
            display: flex;
            flex-direction: column;
            gap: 20px;
        }

        .related-news {
            background: white;
            border-radius: 16px;
            padding: 20px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
        }

        .related-item {
            display: flex;
            gap: 12px;
            padding: 12px 0;
            border-bottom: 1px solid #f8f9fa;
            cursor: pointer;
            transition: all 0.3s ease;
        }

        .related-item:last-child {
            border-bottom: none;
        }

        .related-item:hover {
            background: #f8f9fa;
            border-radius: 8px;
            margin: 0 -8px;
            padding: 12px 8px;
        }

        .related-thumb {
            width: 60px;
            height: 45px;
            border-radius: 8px;
            background: #ddd;
            object-fit: cover;
        }

        .related-content h5 {
            font-size: 13px;
            font-weight: 600;
            color: #2c3e50;
            line-height: 1.3;
            margin-bottom: 4px;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
        }

        .related-meta {
            font-size: 11px;
            color: #7f8c8d;
        }

        /* 移动端适配 */
        @media (max-width: 768px) {
            body {
                padding: 12px;
                padding-bottom: 80px;
            }

            .section {
                padding: 20px;
                margin-bottom: 20px;
            }

            .news-grid {
                grid-template-columns: 1fr;
            }

            .reading-interface-enhanced {
                grid-template-columns: 1fr;
            }

            .category-nav {
                justify-content: flex-start;
            }

            .source-filters {
                justify-content: flex-start;
            }
        }

        /* 加载状态 */
        .loading-skeleton {
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            animation: loading 1.5s infinite;
        }

        @keyframes loading {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
        }

        .skeleton-text {
            height: 16px;
            border-radius: 4px;
            margin-bottom: 8px;
        }

        .skeleton-image {
            height: 160px;
            border-radius: 12px;
            margin-bottom: 12px;
        }
    </style>
</head>
<body>
    <div class="container">
        <!-- RSS来源筛选 -->
        <div class="section">
            <h2 class="section-title">📡 新闻来源筛选</h2>
            <div class="source-filters">
                <button class="filter-btn active">全部来源</button>
                <button class="filter-btn">Yahoo Japan</button>
                <button class="filter-btn">NHK News</button>
                <button class="filter-btn">Asahi Shimbun</button>
                <button class="filter-btn">Mainichi Shimbun</button>
                <button class="filter-btn">Kyodo News</button>
            </div>
        </div>

        <!-- 分类导航 -->
        <div class="section">
            <h2 class="section-title">📋 新闻分类</h2>
            <div class="category-nav">
                <div class="category-item active">
                    <div class="category-icon">📰</div>
                    <div class="category-name">全部</div>
                    <div class="category-count">156</div>
                </div>
                <div class="category-item">
                    <div class="category-icon">🏛️</div>
                    <div class="category-name">政治</div>
                    <div class="category-count">23</div>
                </div>
                <div class="category-item">
                    <div class="category-icon">📈</div>
                    <div class="category-name">経済</div>
                    <div class="category-count">31</div>
                </div>
                <div class="category-item">
                    <div class="category-icon">⚽</div>
                    <div class="category-name">スポーツ</div>
                    <div class="category-count">18</div>
                </div>
                <div class="category-item">
                    <div class="category-icon">💻</div>
                    <div class="category-name">テクノロジー</div>
                    <div class="category-count">27</div>
                </div>
                <div class="category-item">
                    <div class="category-icon">🎭</div>
                    <div class="category-name">エンタメ</div>
                    <div class="category-count">19</div>
                </div>
                <div class="category-item">
                    <div class="category-icon">🌍</div>
                    <div class="category-name">国際</div>
                    <div class="category-count">24</div>
                </div>
                <div class="category-item">
                    <div class="category-icon">🏥</div>
                    <div class="category-name">健康</div>
                    <div class="category-count">14</div>
                </div>
            </div>
        </div>

        <!-- 带图片的新闻卡片 -->
        <div class="section">
            <h2 class="section-title">🖼️ 增强版新闻卡片</h2>
            <div class="news-grid">
                <div class="news-card-enhanced">
                    <div class="card-image-container">
                        <img src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop" alt="酷暑新闻图片" class="card-image">
                        <div class="card-overlay"></div>
                        <div class="card-source-badge">Yahoo Japan</div>
                        <div class="card-category-badge politics">政治</div>
                    </div>
                    <div class="card-content">
                        <h3 class="card-title-enhanced">都内で37℃超 関東-東海で酷暑か</h3>
                        <div class="card-meta">
                            <div class="card-meta-item">
                                <span>📅</span>
                                <span>2025年8月18日</span>
                            </div>
                            <div class="card-meta-item">
                                <span>⏱️</span>
                                <span>3分前</span>
                            </div>
                        </div>
                        <p class="card-summary">東京都内で気温が37度を超え、関東から東海地方にかけて記録的な酷暑となる見込み。熱中症への注意が呼びかけられています。</p>
                        <div class="card-actions">
                            <div class="card-difficulty intermediate">中級 N3</div>
                            <div class="card-stats">
                                <span>👁️ 1.2k</span>
                                <span>💬 45</span>
                                <span>📖 5分</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="news-card-enhanced">
                    <div class="card-image-container">
                        <img src="https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=400&h=300&fit=crop" alt="经济新闻图片" class="card-image">
                        <div class="card-overlay"></div>
                        <div class="card-source-badge">NHK News</div>
                        <div class="card-category-badge economy">経済</div>
                    </div>
                    <div class="card-content">
                        <h3 class="card-title-enhanced">日本のGDP成長率、予想を上回る</h3>
                        <div class="card-meta">
                            <div class="card-meta-item">
                                <span>📅</span>
                                <span>2025年8月18日</span>
                            </div>
                            <div class="card-meta-item">
                                <span>⏱️</span>
                                <span>15分前</span>
                            </div>
                        </div>
                        <p class="card-summary">内閣府が発表した第2四半期のGDP成長率は年率換算で2.1%となり、市場予想の1.8%を上回りました。</p>
                        <div class="card-actions">
                            <div class="card-difficulty advanced">上級 N2</div>
                            <div class="card-stats">
                                <span>👁️ 856</span>
                                <span>💬 23</span>
                                <span>📖 7分</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="news-card-enhanced">
                    <div class="card-image-container">
                        <img src="https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=400&h=300&fit=crop" alt="体育新闻图片" class="card-image">
                        <div class="card-overlay"></div>
                        <div class="card-source-badge">Asahi Shimbun</div>
                        <div class="card-category-badge sports">スポーツ</div>
                    </div>
                    <div class="card-content">
                        <h3 class="card-title-enhanced">大谷翔平、今季30号ホームラン達成</h3>
                        <div class="card-meta">
                            <div class="card-meta-item">
                                <span>📅</span>
                                <span>2025年8月18日</span>
                            </div>
                            <div class="card-meta-item">
                                <span>⏱️</span>
                                <span>32分前</span>
                            </div>
                        </div>
                        <p class="card-summary">エンゼルスの大谷翔平選手が本日の試合で今季30号となるホームランを放ち、ファンを沸かせました。</p>
                        <div class="card-actions">
                            <div class="card-difficulty beginner">初級 N4</div>
                            <div class="card-stats">
                                <span>👁️ 2.3k</span>
                                <span>💬 67</span>
                                <span>📖 4分</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="news-card-enhanced">
                    <div class="card-image-container">
                        <img src="https://images.unsplash.com/photo-1518611012118-696072aa579a?w=400&h=300&fit=crop" alt="科技新闻图片" class="card-image">
                        <div class="card-overlay"></div>
                        <div class="card-source-badge">Kyodo News</div>
                        <div class="card-category-badge tech">テック</div>
                    </div>
                    <div class="card-content">
                        <h3 class="card-title-enhanced">AI技術の進歩で医療分野に革新</h3>
                        <div class="card-meta">
                            <div class="card-meta-item">
                                <span>📅</span>
                                <span>2025年8月18日</span>
                            </div>
                            <div class="card-meta-item">
                                <span>⏱️</span>
                                <span>1時間前</span>
                            </div>
                        </div>
                        <p class="card-summary">人工知能技術の発達により、医療診断の精度向上と治療効果の最適化が期待されています。</p>
                        <div class="card-actions">
                            <div class="card-difficulty advanced">上級 N1</div>
                            <div class="card-stats">
                                <span>👁️ 654</span>
                                <span>💬 12</span>
                                <span>📖 6分</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- 增强版阅读界面 -->
        <div class="section">
            <h2 class="section-title">📖 增强版阅读界面</h2>
            <div class="reading-interface-enhanced">
                <div class="article-content">
                    <div class="article-header-enhanced">
                        <div class="article-source-info">
                            <div class="source-avatar">Y</div>
                            <div class="source-details">
                                <h4>Yahoo Japan News</h4>
                                <p>2025年8月18日 04:10 GMT • 3分前更新</p>
                            </div>
                        </div>
                        
                        <div class="article-categories">
                            <span class="article-tag">🌡️ 天気</span>
                            <span class="article-tag">🏙️ 東京</span>
                            <span class="article-tag">⚠️ 警報</span>
                        </div>

                        <h1 class="article-title">都内で37℃超 関東-東海で酷暑か</h1>
                        <div class="article-meta">
                            <span>📍 東京都内</span>
                            <span>⏱️ 約5分阅读</span>
                            <span>📈 中级 N3</span>
                            <span>👁️ 1,234 次阅读</span>
                        </div>
                    </div>
                    <div class="article-text">
                        <p>東京都内では本日、気温が<span class="highlighted-word">37度</span>を超える<span class="highlighted-word">猛暑</span>となり、<span class="highlighted-word">関東</span>から<span class="highlighted-word">東海地方</span>にかけて記録的な<span class="highlighted-word">酷暑</span>となる見込みです。</p>
                        
                        <p><span class="highlighted-word">気象庁</span>は<span class="highlighted-word">熱中症</span>への注意を呼びかけており、<span class="highlighted-word">水分補給</span>と<span class="highlighted-word">適切</span>な<span class="highlighted-word">休息</span>を取るよう<span class="highlighted-word">市民</span>に<span class="highlighted-word">呼びかけ</span>ています。</p>
                    </div>
                </div>

                <div class="sidebar-enhanced">
                    <div class="sidebar-card">
                        <h3>🎧 音频播放</h3>
                        <div class="audio-player">
                            <div class="audio-main-controls">
                                <button class="play-pause-btn">▶️</button>
                                <div class="audio-info">
                                    <div class="audio-title">都内で37℃超 関東-東海で酷暑か</div>
                                    <div class="audio-progress">
                                        <div class="audio-progress-fill"></div>
                                    </div>
                                    <div class="audio-time">01:23 / 03:45</div>
                                </div>
                            </div>
                            <div class="audio-speed-controls">
                                <button class="speed-btn">0.5x</button>
                                <button class="speed-btn">0.75x</button>
                                <button class="speed-btn active">1.0x</button>
                                <button class="speed-btn">1.25x</button>
                                <button class="speed-btn">1.5x</button>
                            </div>
                        </div>
                    </div>

                    <div class="sidebar-card">
                        <h3>🌐 AI翻译</h3>
                        <div class="control-buttons">
                            <button class="control-btn primary">
                                <span>🌍</span>
                                <span>显示翻译</span>
                            </button>
                        </div>
                        <div class="control-buttons">
                            <button class="control-btn secondary">
                                <span>📝</span>
                                <span>段落翻译</span>
                            </button>
                            <button class="control-btn secondary">
                                <span>📄</span>
                                <span>整篇翻译</span>
                            </button>
                        </div>
                    </div>

                    <div class="sidebar-card">
                        <h3>📚 生词本</h3>
                        <div class="vocab-card">
                            <div class="vocab-word">猛暑 (もうしょ)</div>
                            <div class="vocab-reading">mōsho</div>
                            <div class="vocab-meaning">酷暑，炎热</div>
                        </div>
                        <div class="vocab-card">
                            <div class="vocab-word">熱中症 (ねっちゅうしょう)</div>
                            <div class="vocab-reading">netchūshō</div>
                            <div class="vocab-meaning">中暑</div>
                        </div>
                    </div>

                    <div class="related-news">
                        <h3>🔗 相关新闻</h3>
                        <div class="related-item">
                            <img src="https://images.unsplash.com/photo-1504608524841-42fe6f032b4b?w=120&h=90&fit=crop" alt="相关新闻" class="related-thumb">
                            <div class="related-content">
                                <h5>夏の電力需要、過去最高を記録</h5>
                                <div class="related-meta">NHK News • 1時間前</div>
                            </div>
                        </div>
                        <div class="related-item">
                            <img src="https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=120&h=90&fit=crop" alt="相关新闻" class="related-thumb">
                            <div class="related-content">
                                <h5>熱中症による救急搬送が増加</h5>
                                <div class="related-meta">Asahi • 2時間前</div>
                            </div>
                        </div>
                        <div class="related-item">
                            <img src="https://images.unsplash.com/photo-1446776877081-d282a0f896e2?w=120&h=90&fit=crop" alt="相关新闻" class="related-thumb">
                            <div class="related-content">
                                <h5>気候変動と異常気象の関連性</h5>
                                <div class="related-meta">Mainichi • 3時間前</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>