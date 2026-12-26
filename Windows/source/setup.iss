; OPPOSITE HEARTS: установщик для Windows. Собирается сценарием build.ps1 (Inno Setup 6.7 или новее).
; Игра ставится для текущего пользователя, права администратора не нужны. Сохранения лежат отдельно от программы, в %LOCALAPPDATA%\OppositeHearts\saves:
; установка новой версии поверх старой их не трогает, а при удалении игры о них спрашивают.

#ifndef GameVer
  #error Запускайте build.ps1: он передаёт сюда номер версии и папку игры
#endif
#define Title "OPPOSITE HEARTS"
#define Exe "OppositeHearts.exe"

[Setup]
AppId={{6E0B1C52-7F0E-4C1B-9A55-0B2B5E1D2A77}
AppName={#Title}
AppVersion={#GameVer}
AppVerName={#Title} {#GameVer}
AppPublisher={#Title}
AppComments=Оппозитные чувства. Визуальная новелла
VersionInfoVersion={#GameVer}.0
VersionInfoProductName={#Title}
VersionInfoDescription={#Title}: установка
DefaultDirName={autopf}\OppositeHearts
DefaultGroupName={#Title}
DisableProgramGroupPage=yes
DisableWelcomePage=no
DisableDirPage=no
UsePreviousAppDir=yes
PrivilegesRequired=lowest
MinVersion=10.0
ArchitecturesInstallIn64BitMode=x64compatible
OutputBaseFilename=OppositeHearts_Setup
UninstallDisplayName={#Title}
UninstallDisplayIcon={app}\{#Exe}
AppMutex=OppositeHearts.Game
SetupMutex=OppositeHearts.Setup
CloseApplications=yes
RestartApplications=no
; Рисунки уже сжаты художником: они кладутся внутрь как есть. Сжимаются только программа и текст
Compression=lzma2/max
SolidCompression=no
SetupIconFile=icon.ico
WizardStyle=modern dark hidebevels
WizardImageFile=wizard.png
WizardSmallImageFile=wizard_small.png
WizardSmallImageBackColor=none

[Languages]
Name: "ru"; MessagesFile: "compiler:Languages\Russian.isl"

[Messages]
ru.WelcomeLabel1={#Title}
ru.WelcomeLabel2=Установка визуальной новеллы «Оппозитные чувства», версия {#GameVer}.%n%nИгра займёт около 500 МБ и работает без интернета.%n%nЕсли на компьютере уже стоит прошлая версия, сохранения останутся на месте.
ru.FinishedHeadingLabel=Игра установлена
ru.FinishedLabel=Запустить её можно значком на рабочем столе или из меню «Пуск».
ru.ClickFinish=Приятной дороги.

[Tasks]
Name: "desktop"; Description: "Значок на рабочем столе"

[InstallDelete]
; При обновлении от прошлой версии не остаётся лишних рисунков. Папка чистится, только если в ней действительно лежит эта игра
Type: filesandordirs; Name: "{app}\game"; Check: OwnFolder

[Files]
Source: "bin\{#Exe}"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Game}\index.html"; DestDir: "{app}\game"; Flags: ignoreversion
Source: "{#Game}\art\*"; DestDir: "{app}\game\art"; Flags: ignoreversion nocompression

[Icons]
Name: "{autoprograms}\{#Title}"; Filename: "{app}\{#Exe}"; Comment: "Оппозитные чувства. Визуальная новелла"; AppUserModelID: "OppositeHearts.Game"
Name: "{autodesktop}\{#Title}"; Filename: "{app}\{#Exe}"; Comment: "Оппозитные чувства. Визуальная новелла"; AppUserModelID: "OppositeHearts.Game"; Tasks: desktop

[Run]
Filename: "{app}\{#Exe}"; Description: "Запустить игру"; Flags: nowait postinstall skipifsilent

[Code]
function OwnFolder(): Boolean;
begin
  Result := FileExists(ExpandConstant('{app}\{#Exe}')) and FileExists(ExpandConstant('{app}\game\index.html'));
end;

function Data(): String;
begin
  Result := ExpandConstant('{localappdata}\OppositeHearts');
end;

{ Сохранения без спроса не удаляются. В тихом режиме они остаются всегда }
procedure CurUninstallStepChanged(Step: TUninstallStep);
var
  Keep: Boolean;
begin
  if (Step <> usPostUninstall) or not DirExists(Data()) then
    Exit;
  Keep := True;
  if not UninstallSilent() then
    Keep := MsgBox('Игра удалена. Оставить на компьютере сохранения, галерею и настройки?' + #13#10#13#10 +
      '«Да»: они останутся, и если поставить игру снова, история продолжится с того же места.' + #13#10 +
      '«Нет»: всё прохождение будет стёрто без возможности вернуть.', mbConfirmation, MB_YESNO or MB_DEFBUTTON1) = IDYES;
  if not Keep then
    DelTree(Data(), True, True, True)
  else if FileExists(Data() + '\saves\oh22_ver.json') then
  begin
    { Прохождение целиком лежит в папке saves. Остальное можно убрать: это временные файлы движка и распакованная переносная версия }
    DelTree(Data() + '\WebView2', True, True, True);
    DelTree(Data() + '\game', True, True, True);
    DeleteFile(Data() + '\game.txt');
  end;
end;
