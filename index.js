const express = require('express');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const ALLOWED_CATEGORIES = ['business', 'economic', 'finances', 'politics'];

function getRssUrl(category) {
    const rssUrls = {
        'business': 'https://www.vedomosti.ru/rss/rubric/business',
        'economic': 'https://www.vedomosti.ru/rss/rubric/economics',
        'finances': 'https://www.vedomosti.ru/rss/rubric/finance', 
        'politics': 'https://www.vedomosti.ru/rss/rubric/politics'
    };
    return rssUrls[category];
}

async function getNewsFromRss(category, count) {
    let rssUrl = getRssUrl(category);
    
    try {
        const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`;
        
        console.log(`Запрос к RSS2JSON: ${apiUrl}`);
        
        const response = await axios.get(apiUrl, { timeout: 10000 });
        
        if (response.data.status === 'ok') {
            return response.data.items.slice(0, count);
        } else {
            throw new Error('Ошибка при получении RSS');
        }
    } catch (error) {
        console.error(error.message);
        throw error;
    }
}

function getCategoryName(category) {
    const categoryNames = {
        'business': 'Бизнес',
        'economic': 'Экономика', 
        'finances': 'Финансы',
        'politics': 'Политика'
    };
    return categoryNames[category] || category;
}

app.get('/:count/news/for/:category', async (req, res) => {
    try {
        const count = parseInt(req.params.count);
        const category = req.params.category.toLowerCase();

        console.log(`Получен запрос: /${count}/news/for/${category}`);

        if (isNaN(count) || count <= 0) {
            return res.status(400).send('Количество новостей должно быть положительным числом');
        }

        const news = await getNewsFromRss(category, count);
        const categoryName = getCategoryName(category);

        console.log(`Получено ${news ? news.length : 0} новостей`);

        const processedNews = news ? news.map(item => {
            let description = item.description ? 
                item.description.replace(/<[^>]*>/g, '') : 
                'Описание отсутствует';
            
            description = description.replace(/\s+/g, ' ').trim();
        
            if (description.length > 300) {
                description = description.substring(0, 300) + '...';
            }
            
            return {
                title: item.title,
                description: description
            };
        }) : [];

        res.render('news', {
            count: count,
            category: categoryName,
            news: processedNews
        });

    } catch (error) {
        console.error(error.message);
        
        let errorMessage = `${error.message}`;
        if (error.response) {
            errorMessage += ` (Status: ${error.response.status})`;
        }
        
        res.status(500).send(`
             <p>${errorMessage}</p>
        `);
    }
});

app.listen(PORT, () => {
    console.log(` сервер запущен http://localhost:${PORT}`);
    console.log(' проверить быстрей:');
    console.log(`   http://localhost:${PORT}/5/news/for/business`);
    console.log(`   http://localhost:${PORT}/5/news/for/economic`);
    console.log(`   http://localhost:${PORT}/5/news/for/finances`);
    console.log(`   http://localhost:${PORT}/5/news/for/politics`);
});