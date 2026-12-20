# Komut İşleyicisi Yazma

Minecraft'ta komutlar, hem normal oyuncuların hem de sunucu operatörlerinin oyunun daha düşük seviyeli yönleriyle etkileşim kurmasının birincil yoludur. Basit sohbet mesajlarından karmaşık sunucu yönetim komutlarına kadar geniş bir görev yelpazesinde kullanılabilirler. Bu eğitimde, oyuncuların sunucuya karşı oynayabileceği temel bir Taş-Kağıt-Makas komut işleyicisi oluşturacağız.

Pumpkin, komutları ele almak için her komutun bir 'ağaç' yapısına sahip olmasına dayanan kendi sistemine sahiptir; bu ağaç, komutun ve argümanlarının tam yapısını tanımlar. Ağaçtaki her düğüm bir komutu veya argümanı temsil eder ve ağaç, çalıştırılacak komutu ve parametrelerini belirlemek için dolaşılır.

Bu eğitimin dayandığı orijinal [Taş-Kağıt-Makas eklentisini](https://github.com/ploxxxy/rock-paper-scissors-mc) yazdığı için [ploxxxy](https://github.com/ploxxxy)'ye de teşekkür ederiz.

## Temelleri ekleme

Pumpkin'deki her komut, `CommandHandler` trait'ini uygulayan bir yapı olarak tanımlanır. Bu trait, gönderici, sunucu ve tüketilen argümanları parametre olarak alan ve `Result<i32, CommandError>` döndüren `async` bir `handle` metodunun uygulanmasını gerektirir. Şimdi bu yapıyı tanımlayalım:

```rust
use pumpkin_plugin_api::{
    Context, Plugin, PluginMetadata, Server,
    command::{Command, CommandError, CommandNode, CommandSender, ConsumedArgs},
    commands::CommandHandler,
    permission::{Permission, PermissionDefault},
    text::{NamedColor, TextComponent},
};

struct RockPaperScissorsExecutor;
impl CommandHandler for RockPaperScissorsExecutor {
    async fn handle(
        &self,
        _sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        Ok(1)
    }
}
```

Bu kod, `CommandHandler` trait'ini uygulayan boş bir `RockPaperScissorsExecutor` yapısını tanımlar. `handle` metodu çağrıldığında `Ok(1)` döndürecek şekilde tanımlanmıştır.
İçe aktarmalar (imports), bu eğitimin ilerleyen bölümlerinde kullanacağımız türleri şimdiden içerir.

## Yardımcı enum'ları ekleme

Önce `rand` crate'ini şu komutla kurun:

```bash
cargo add rand
```

İşimizi kolaylaştırmak için, oyunun olası seçimlerini ve sonuçlarını temsil eden birkaç enum ve rastgele seçim üretip sonucu kontrol eden birkaç fonksiyon da tanımlayacağız. Bunları eklenti kodunuza ekleyin.

```rust
#[derive(PartialEq, Debug, Clone, Copy)]
enum Choice {
    Rock,
    Paper,
    Scissors,
}

enum Outcome {
    Win,
    Lose,
    Draw,
}

impl Choice {
    pub fn beats(&self, other: &Choice) -> Outcome {
        if self == other {
            return Outcome::Draw;
        }

        match (self, other) {
            (Choice::Rock, Choice::Scissors) => Outcome::Win,
            (Choice::Paper, Choice::Rock) => Outcome::Win,
            (Choice::Scissors, Choice::Paper) => Outcome::Win,
            _ => Outcome::Lose,
        }
    }
}

fn get_random_choice() -> Choice {
    let choices = [Choice::Rock, Choice::Paper, Choice::Scissors];
    let index = rand::random_range(0..3);
    choices[index]
}
```

Şimdi `RockPaperScissorsExecutor` yapısını bir `Choice` parametresi kabul edecek şekilde değiştirmeli ve oyun mantığını uygulamalıyız.

```rust
struct RockPaperScissorsExecutor(Choice); // [!code ++]
struct RockPaperScissorsExecutor; // [!code --]

impl CommandHandler for RockPaperScissorsExecutor {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        let player_choice = self.0; // [!code ++:3]
        let computer_choice = get_random_choice();
        Ok(1)
    }
}
```

Bu kod, daha sonra oyuncunun seçimini geçmemize ve oyun mantığında kullanmamıza, ayrıca bilgisayarın seçimiyle karşılaştırıp oyunun sonucunu belirlememize olanak tanır.

## Oyun Mantığını Uygulama

Artık oyun mantığını uygulamaya ve sonucu oyunculara göstermeye geçebiliriz.

Önce oyuncuya kendi seçimini ve bilgisayarın seçimini göstereceğiz. Bu kodu eklentinize ekleyin:

```rust
impl CommandHandler for RockPaperScissorsExecutor {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        let player_choice = self.0;
        let computer_choice = get_random_choice();

        // [!code ++:9]
        let you_chose = TextComponent::text("Senin seçimin: ")
            .add_child(TextComponent::text(&format!("{:?}", player_choice)))
            .color_named(NamedColor::Aqua);
        sender.send_message(you_chose);

        let i_chose = TextComponent::text("Benim seçimim: ")
            .add_child(TextComponent::text(&format!("{:?}", computer_choice)))
            .color_named(NamedColor::Gold);
        sender.send_message(i_chose);
    }
}
```

Ardından oyun sonucunu hesaplayıp oyuncuya gösterebiliriz. Bu kodu eklentinize ekleyin:

```rust
impl CommandHandler for RockPaperScissorsExecutor {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        // Mevcut kod

        let message = match player_choice.beats(&computer_choice) { // [!code ++:6]
            Outcome::Win => TextComponent::text("Kazandın!").color_named(NamedColor::Green),
            Outcome::Lose => TextComponent::text("Kaybettin!").color_named(NamedColor::Red),
            Outcome::Draw => TextComponent::text("Berabere!").color_named(NamedColor::Yellow),
        };
        sender.send_message(message);

        Ok(1)
    }
}
```

İşte bu kadar! Temel mantık tamamlandı. Şimdi yapmamız gereken son bir şey kaldı.

## Komut ağacını oluşturma ve kaydetme

Daha önce belirtildiği gibi bir komut ağacı oluşturmamız ve bunu sunucuya kaydetmemiz gerekiyor. Bu, oyuncuların eklentimizin komutlarını çalıştırmasını sağlar.

Bir komut ağacı oluşturmak çok zor değildir, ancak komutun ve argümanlarının tam yapısını bilmeniz gerekir. Bu durumda `rock-paper-scissors` adlı bir komutumuz var; bu komut bir adet zorunlu argüman alır (oyuncunun seçimi).

Komut ağacı `Command::new()` fonksiyonu ile başlatılır. Bu fonksiyon iki argüman alır: ilk elemanı ana komut adı olan isim listesi ve diğerleri komutun takma adlarıdır; ayrıca yardım menüsünde kullanılan bir komut açıklaması. Ardından, komutu döndürdüğü için çağrıların zincirlenmesine izin veren `.then()` yöntemiyle ağaca 'dal' ekleyebiliriz. Bu yöntem, `CommandNode::literal()` veya `CommandNode::argument()` fonksiyonlarıyla oluşturulabilen bir 'yaprak' kabul eder.

Taş-kağıt-makas komutu için, oyuncunun seçimi için her biri bir `CommandNode::literal()` yaprak düğümü olan 3 ayrı dal oluşturacağız. Komut ağacını ayrıca sunucuya `hello-pumpkin:command.rockpaperscissors` yetkisiyle (`permission`) kaydedeceğiz; bu yetkiye sahip olan herkes komutu çalıştırabilir. Aşağıdaki kodu `on_load()` yöntemine ekleyin:

```rust
struct HelloPlugin;
impl Plugin for HelloPlugin {
    fn new() -> Self {
        HelloPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        // Mevcut kod
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        // Mevcut kod

        let command = Command::new( // [!code ++:21]
            &["rps".to_string(), "rockpaperscissors".to_string()],
            "Sunucuyla Taş Kağıt Makas oyna.",
        )
        .then(CommandNode::literal("rock").execute(RockPaperScissorsExecutor(Choice::Rock)))
        .then(CommandNode::literal("paper").execute(RockPaperScissorsExecutor(Choice::Paper)))
        .then(
            CommandNode::literal("scissors").execute(RockPaperScissorsExecutor(Choice::Scissors)),
        );

        let permission = Permission {
            node: "hello-pumpkin:command.rockpaperscissors".to_string(),
            description: "Oyuncunun taş kağıt makas oynamasına izin verir".to_string(),
            default: PermissionDefault::Allow,
            children: Vec::new(),
        };

        context.register_permission(&permission)?;
        context
            .register_command(command, "hello-pumpkin:command.rockpaperscissors".to_string())
            .await;
        Ok(())
    }
}
```

Hepsi bu kadar! Eklentiyi derlediğinizde aşağıdaki komutu çalıştırarak test edebilirsiniz:

```bash
/rps rock
```
