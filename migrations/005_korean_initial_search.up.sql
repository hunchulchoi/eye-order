-- HQ may search only clinic and product labels, including Korean initial consonants.
-- It deliberately accepts neither customer nor delivery fields.
CREATE OR REPLACE FUNCTION korean_initials(source text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
STRICT
AS $$
DECLARE
  result text := '';
  character text;
  codepoint integer;
  initial_index integer;
  initials text[] := ARRAY['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
BEGIN
  FOR character IN SELECT regexp_split_to_table(source, '') LOOP
    codepoint := unicode(character);
    IF codepoint BETWEEN 44032 AND 55203 THEN
      initial_index := ((codepoint - 44032) / 588)::integer;
      result := result || initials[initial_index + 1];
    ELSE
      result := result || lower(character);
    END IF;
  END LOOP;
  RETURN result;
END;
$$;
