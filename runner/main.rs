// Reference adapter. The ordered bullet list in a skill defines routing rules.
use std::io::{self, Read};

fn route<'a>(skill: &'a str, prompt: &str) -> Option<&'a str> {
    let prompt = prompt.to_lowercase();
    for line in skill.lines() {
        if let Some((phrase, label)) = line.trim().strip_prefix("- ").and_then(|s| s.split_once(" => ")) {
            if phrase == "*" || prompt.contains(&phrase.to_lowercase()) {
                return Some(label.trim());
            }
        }
    }
    None
}

fn main() -> io::Result<()> {
    let mut input = String::new();
    io::stdin().take(9 * 1024 * 1024).read_to_string(&mut input)?;
    let (skill, prompt) = input.split_once('\0').ok_or(io::ErrorKind::InvalidData)?;
    let label = route(skill, prompt).ok_or(io::ErrorKind::InvalidInput)?;
    println!("{label}");
    Ok(())
}

#[test]
fn honors_order_and_changes() {
    assert_eq!(route("Header\n- crash => bug\n- * => task", "CRASH"), Some("bug"));
    assert_eq!(route("- crash => urgent", "a crash"), Some("urgent"));
    assert_eq!(route("- * => task", "hello"), Some("task"));
    assert_eq!(route("No rules", "hello"), None);
}
