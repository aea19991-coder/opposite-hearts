<p align="center"><img src="Shared/assets/logo.png" width="560" alt="Opposite Hearts. Оппозитные чувства"></p>

Визуальная новелла о Японии, оппозитных моторах и людях, которые учатся говорить прямо. Главный герой, инженер Эран Такахаси, ездит на Subaru Legacy и случайно знакомится с Аой Накамурой и её Impreza. История меняется от ответов игрока, у неё 14 концовок. Язык русский, интернет для игры не нужен.

**Играть в браузере или поставить на iPhone:** https://aea19991-coder.github.io/opposite-hearts/

На iPhone откройте этот адрес в Safari, нажмите «Поделиться» → «На экран „Домой“» и запускайте игру новым значком. Она один раз скачает рисунки (468 МБ) и дальше обходится без сети.

## Что в папках

| Папка | Что там |
| --- | --- |
| `Shared/game` | сама игра: страница `index.html` и рисунки. Её без изменений берут все приложения |
| `Shared/source` | текст истории, код, сборка страницы, проверки |
| `Shared/assets` | логотип и рисунки для значка |
| `Shared/documentation` | перенос сохранений, сборка, устройство проекта |
| `Windows` | окно игры на C# и WebView2, установщик Inno Setup |
| `Android` | проект для Android Studio |
| `iOS` | проект для Xcode и веб-версия (PWA) |

Готовых установщиков в репозитории нет, они собираются из исходников.

## Сборка

Сначала страница игры, потом приложение для нужной платформы:

```powershell
cd Shared\source
powershell -ExecutionPolicy Bypass -File build.ps1 -Pwa ..\..\iOS\PWA -Site https://aea19991-coder.github.io/opposite-hearts/

cd ..\..\Windows\source   # нужен Inno Setup 6
powershell -ExecutionPolicy Bypass -File build.ps1

cd ..\..\Android\source   # нужна Android Studio или JDK 17 и Android SDK
powershell -ExecutionPolicy Bypass -File build.ps1
```

Для iPhone откройте `iOS/OppositeHearts.xcodeproj` в Xcode 16 или новее. Подробности в [Shared/documentation/build.html](Shared/documentation/build.html).

## Проверки

После каждого изменения GitHub Actions собирает приложения для Android и iPhone и проходит игру в эмуляторах и симуляторах: все концовки, сохранения, перенос, поворот экрана, внезапное закрытие. Снимки экрана и журналы складываются в ветки `report-*`.
