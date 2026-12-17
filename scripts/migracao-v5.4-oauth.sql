-- Incremental, execute após a migração v5 revisada. Não apaga dados.
BEGIN;
CREATE OR REPLACE FUNCTION public.completar_candidato_oauth_v54(p_usuario uuid,p_candidato jsonb,p_endereco jsonb,p_telefone jsonb)
RETURNS integer LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE perfil public.usuario%ROWTYPE; novo_candidato integer; novo_endereco integer; cpf_limpo text;
BEGIN
    -- Serializa tentativas do mesmo usuário inclusive antes de existir public.usuario.
    PERFORM pg_advisory_xact_lock(hashtextextended(p_usuario::text, 54));
    SELECT * INTO perfil FROM public.usuario WHERE id_usuario=p_usuario FOR UPDATE;
    IF FOUND AND (perfil.perfil_usuario <> 'Candidato' OR NOT perfil.ativo) THEN
        RAISE EXCEPTION 'Perfil não autorizado para cadastro de candidato';
    END IF;
    SELECT id_candidato INTO novo_candidato FROM public.candidato WHERE id_usuario=p_usuario;
    IF FOUND THEN RETURN novo_candidato; END IF;
    cpf_limpo := regexp_replace(p_candidato->>'cpf','[^0-9]','','g');
    PERFORM pg_advisory_xact_lock(hashtextextended(cpf_limpo,55));
    IF EXISTS(SELECT 1 FROM public.candidato WHERE regexp_replace(cpf,'[^0-9]','','g')=cpf_limpo) THEN
        RAISE EXCEPTION 'CPF já cadastrado em outra conta';
    END IF;
    INSERT INTO public.usuario(id_usuario,perfil_usuario) VALUES(p_usuario,'Candidato')
        ON CONFLICT(id_usuario) DO NOTHING;
    SELECT * INTO perfil FROM public.usuario WHERE id_usuario=p_usuario FOR UPDATE;
    IF perfil.perfil_usuario <> 'Candidato' OR NOT perfil.ativo THEN RAISE EXCEPTION 'Perfil não autorizado'; END IF;
    INSERT INTO public.endereco(logradouro,numero,complemento,bairro,cidade,estado,cep)
        VALUES(p_endereco->>'logradouro',p_endereco->>'numero',p_endereco->>'complemento',p_endereco->>'bairro',p_endereco->>'cidade',p_endereco->>'estado',p_endereco->>'cep') RETURNING id_endereco INTO novo_endereco;
    INSERT INTO public.candidato(id_usuario,id_endereco,nome,cpf,data_nascimento)
        VALUES(p_usuario,novo_endereco,p_candidato->>'nome',p_candidato->>'cpf',(p_candidato->>'data_nascimento')::date) RETURNING id_candidato INTO novo_candidato;
    PERFORM public.substituir_telefones_v4(p_usuario,jsonb_build_array(p_telefone));
    RETURN novo_candidato;
END;
$$;
REVOKE ALL ON FUNCTION public.completar_candidato_oauth_v54(uuid,jsonb,jsonb,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.completar_candidato_oauth_v54(uuid,jsonb,jsonb,jsonb) TO service_role;
COMMIT;
