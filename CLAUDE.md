# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Japanese news reading learning tool (JPRSSLearnTool) - an AI-driven learning assistant that provides immersive reading experiences for Japanese language learners using real-time news content.

## Architecture Overview

### Data Flow Architecture
```
RSS Source → Content Parsing → AI Analysis → Result Caching → User Interface
```

### Core Modules
- **Content Acquisition Module**: RSS parsing, content scraping
- **AI Analysis Module**: translation, vocabulary analysis, grammar parsing
- **Caching System**: AI result storage, fast response
- **User Interface**: reading interface, learning tools

### Key Technical Considerations
- **Caching Strategy**: Cache AI-generated content (translations, vocabulary explanations, grammar notes, practice questions, user learning data)
- **Non-Caching Strategy**: Do NOT cache full original news content or copyrighted original content
- **Copyright Compliance**: Only cache RSS links and summaries, not full articles. The value is in AI-generated learning assistance.

## Business Model
- **Monetization**: Activation code direct sales
- **Pricing**: 
  - Regular price: 39.9 yuan
  - Early bird price: 9.9 yuan (development/testing period)
- **Legal Position**: Learning tool provider, not content distributor

## Development Roadmap

### MVP Stage (Current)
- Basic RSS content acquisition
- Simple reading interface
- Basic Chinese translation
- Vocabulary lookup functionality
- Early bird pricing system

### Beta Stage
- TTS voice playback
- Detailed grammar annotations
- Vocabulary difficulty marking
- User learning records
- Multi-news source support

### Full Release Stage
- Practice question system
- Learning progress analysis
- Personalized recommendations
- Community features
- Mobile端适配

## Risk Management
- **Legal Risk**: Follow RSS terms strictly, don't store full original content, focus on AI value-added services
- **Technical Risk**: AI interface cost control, multi-vendor backup, cache mechanisms to reduce call frequency
- **Market Risk**: Early bird pricing for rapid validation, user feedback-driven iteration

## Success Metrics
- **Product Metrics**: Daily active users, user retention rate, average learning time, feature usage rate
- **Business Metrics**: Activation code sales, user conversion rate, average order value, user LTV
- **Content Metrics**: AI analysis accuracy, user satisfaction score, cache hit rate, content update frequency

## Key Skills Needed
- Frontend development (user interface)
- Backend development (API and data processing)
- AI engineering (model integration and optimization)
- Product design (user experience)
- Japanese language expertise (content quality control)

## Important Notes
- The project is currently in the planning/documentation phase with no code implemented yet
- All development should consider copyright compliance from day one
- AI services will be critical for translation, TTS, and content analysis
- Caching strategy is essential for cost control and performance